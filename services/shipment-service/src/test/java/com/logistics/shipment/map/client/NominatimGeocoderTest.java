package com.logistics.shipment.map.client;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.logistics.common.dto.GeocodeResponse;
import com.logistics.shipment.map.exception.MapServiceUnavailableException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class NominatimGeocoderTest {

    private static final String HANG_BAI =
            "[{\"lat\":\"21.0254100\",\"lon\":\"105.8532200\",\"display_name\":\"Phố Hàng Bài, Phường Cửa Nam, Thành phố Hà Nội\"}]";

    private final List<String> queries = new ArrayList<>();
    private final List<String> urls = new ArrayList<>();

    private NominatimGeocoder geocoder(Function<String, String> responseForQuery) {
        return new NominatimGeocoder(new ObjectMapper(), "https://nominatim.example", "105.72,21.10,105.92,20.95", "vn", 0,
                (URI uri) -> {
                    urls.add(uri.toString());
                    String q = query(uri);
                    queries.add(q);
                    return responseForQuery.apply(q);
                });
    }

    private static String query(URI uri) {
        for (String part : uri.getRawQuery().split("&")) {
            if (part.startsWith("q=")) {
                return URLDecoder.decode(part.substring(2), StandardCharsets.UTF_8);
            }
        }
        return "";
    }

    @Test
    @DisplayName("Finds a full address inside the service area and returns real coordinates")
    void findsFullAddress() {
        GeocodeResponse hit = geocoder(q -> HANG_BAI).geocode("12 Hang Bai, Phuong Cua Nam");

        assertThat(hit.isSuccess()).isTrue();
        assertThat(hit.getLatitude()).isEqualTo(21.02541);
        assertThat(hit.getLongitude()).isEqualTo(105.85322);
        assertThat(hit.getProvider()).isEqualTo("NOMINATIM");
        assertThat(urls.get(0)).contains("viewbox=").contains("bounded=1").contains("countrycodes=vn").contains("format=jsonv2");
    }

    @Test
    @DisplayName("Old district names may find nothing, so it retries with the house number and street only")
    void retriesWithStreetOnly() {
        GeocodeResponse hit = geocoder(q -> q.equals("12 Hang Bai") ? HANG_BAI : "[]")
                .geocode("12 Hang Bai, Hoan Kiem");

        assertThat(queries).containsExactly("12 Hang Bai, Hoan Kiem", "12 Hang Bai");
        assertThat(hit.getLatitude()).isEqualTo(21.02541);
    }

    @Test
    @DisplayName("No match at all raises an error so the map service can use its approximation")
    void noMatchFails() {
        assertThatThrownBy(() -> geocoder(q -> "[]").geocode("1 Nowhere Street, Quan 99"))
                .isInstanceOf(MapServiceUnavailableException.class);
    }

    @Test
    @DisplayName("A repeated address is served from the cache (Nominatim usage policy)")
    void cachesResults() {
        NominatimGeocoder geocoder = geocoder(q -> HANG_BAI);
        geocoder.geocode("12 Hang Bai, Phuong Cua Nam");
        geocoder.geocode("12 HANG BAI, PHUONG CUA NAM ");

        assertThat(urls).hasSize(1);
    }
}
