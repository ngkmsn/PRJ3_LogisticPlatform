package com.logistics.shipment.map.client;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.logistics.common.dto.GeocodeResponse;
import com.logistics.shipment.map.exception.MapServiceUnavailableException;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;

/**
 * Real geocoding through OpenStreetMap Nominatim.
 *
 * Vietnamese addresses typed by customers rarely match OSM as-is: since the 2025 administrative
 * reform OSM uses the new ward names, so old district names often find nothing, and an unbounded
 * search for a common street name can land in another province. The lookup is therefore bounded
 * to the service area (a viewbox, inner Hanoi by default) and tries, in order, the full
 * address and then its first part (house number and street). No match raises
 * MapServiceUnavailableException so the map service can fall back to its approximation.
 *
 * Usage policy of the public server: at most one request per second, an identifying User-Agent,
 * and results cached. All three are honoured here.
 */
@ApplicationScoped
public class NominatimGeocoder {

    private static final Logger log = LoggerFactory.getLogger(NominatimGeocoder.class);
    public static final String PROVIDER_NAME = "NOMINATIM";
    private static final int CACHE_SIZE = 500;

    @ConfigProperty(name = "logistics.map.geocoding.url", defaultValue = "https://nominatim.openstreetmap.org")
    String baseUrl;

    /** minLon,maxLat,maxLon,minLat: inner Hanoi. Empty for an unbounded search. */
    @ConfigProperty(name = "logistics.map.geocoding.viewbox", defaultValue = "105.72,21.10,105.92,20.95")
    String viewbox;

    @ConfigProperty(name = "logistics.map.geocoding.country-codes", defaultValue = "vn")
    String countryCodes;

    @ConfigProperty(name = "logistics.map.geocoding.user-agent", defaultValue = "PRJ3-LogisticsPlatform/0.1 (logistics demo)")
    String userAgent;

    @ConfigProperty(name = "logistics.map.geocoding.min-interval-ms", defaultValue = "1100")
    long minIntervalMs;

    @Inject
    ObjectMapper objectMapper;

    private final HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
    private Function<URI, String> fetcher = this::httpGet;
    private long lastRequestAtMs;

    private final Map<String, GeocodeResponse> cache = new LinkedHashMap<>(64, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, GeocodeResponse> eldest) {
            return size() > CACHE_SIZE;
        }
    };

    public NominatimGeocoder() {
    }

    /** For tests: fixed settings and a fake HTTP fetch. */
    NominatimGeocoder(ObjectMapper objectMapper, String baseUrl, String viewbox, String countryCodes,
                      long minIntervalMs, Function<URI, String> fetcher) {
        this.objectMapper = objectMapper;
        this.baseUrl = baseUrl;
        this.viewbox = viewbox;
        this.countryCodes = countryCodes;
        this.userAgent = "test";
        this.minIntervalMs = minIntervalMs;
        this.fetcher = fetcher;
    }

    public GeocodeResponse geocode(String address) {
        String key = address.trim().toLowerCase(Locale.ROOT);
        synchronized (cache) {
            GeocodeResponse cached = cache.get(key);
            if (cached != null) {
                return cached;
            }
        }

        for (String query : candidateQueries(address)) {
            GeocodeResponse hit = search(address, query);
            if (hit != null) {
                synchronized (cache) {
                    cache.put(key, hit);
                }
                return hit;
            }
        }
        throw new MapServiceUnavailableException("No Nominatim match for '" + address + "'", PROVIDER_NAME);
    }

    /** The full address first, then its first comma-separated part (house number and street). */
    static List<String> candidateQueries(String address) {
        List<String> queries = new ArrayList<>();
        String full = address.trim();
        queries.add(full);
        int comma = full.indexOf(',');
        if (comma > 0) {
            String street = full.substring(0, comma).trim();
            if (!street.isEmpty() && !street.equalsIgnoreCase(full)) {
                queries.add(street);
            }
        }
        return queries;
    }

    private GeocodeResponse search(String originalAddress, String query) {
        StringBuilder url = new StringBuilder(baseUrl.replaceAll("/+$", ""))
                .append("/search?format=jsonv2&limit=1&q=").append(encode(query));
        if (countryCodes != null && !countryCodes.isBlank()) {
            url.append("&countrycodes=").append(encode(countryCodes.trim()));
        }
        if (viewbox != null && !viewbox.isBlank()) {
            url.append("&viewbox=").append(encode(viewbox.trim())).append("&bounded=1");
        }

        String body = rateLimited(() -> fetcher.apply(URI.create(url.toString())));
        try {
            JsonNode results = objectMapper.readTree(body);
            if (!results.isArray() || results.isEmpty()) {
                log.debug("Nominatim: no match for query '{}'", query);
                return null;
            }
            JsonNode best = results.get(0);
            double lat = Double.parseDouble(best.path("lat").asText());
            double lon = Double.parseDouble(best.path("lon").asText());
            String formatted = best.path("display_name").asText(query);
            log.info("Nominatim: '{}' -> ({}, {}) via query '{}'", originalAddress, lat, lon, query);
            return GeocodeResponse.success(originalAddress, formatted, lat, lon, PROVIDER_NAME);
        } catch (IOException | NumberFormatException e) {
            throw new MapServiceUnavailableException("Unreadable Nominatim response: " + e.getMessage(), e, PROVIDER_NAME);
        }
    }

    /** One request at a time, at least minIntervalMs apart (Nominatim usage policy). */
    private synchronized String rateLimited(java.util.function.Supplier<String> call) {
        long wait = lastRequestAtMs + minIntervalMs - System.currentTimeMillis();
        if (wait > 0) {
            try {
                Thread.sleep(wait);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new MapServiceUnavailableException("Interrupted while waiting for Nominatim", e, PROVIDER_NAME);
            }
        }
        try {
            return call.get();
        } finally {
            lastRequestAtMs = System.currentTimeMillis();
        }
    }

    private String httpGet(URI uri) {
        HttpRequest request = HttpRequest.newBuilder(uri)
                .timeout(Duration.ofSeconds(5))
                .header("User-Agent", userAgent)
                .header("Accept-Language", "vi,en")
                .GET()
                .build();
        try {
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw new MapServiceUnavailableException("Nominatim returned HTTP " + response.statusCode(), PROVIDER_NAME);
            }
            return response.body();
        } catch (IOException e) {
            throw new MapServiceUnavailableException("Nominatim unreachable: " + e.getMessage(), e, PROVIDER_NAME);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new MapServiceUnavailableException("Nominatim request interrupted", e, PROVIDER_NAME);
        }
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
