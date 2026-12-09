package com.logistics.notification.client;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.logistics.common.security.ServiceTokenManager;
import io.quarkus.arc.DefaultBean;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Calls user-service GET /users/{id}/contact with a service token (audience user-service, scope
 * users:read-contact). Found emails are cached for a while so a busy order does not trigger one
 * lookup per status change.
 */
@DefaultBean
@ApplicationScoped
public class DefaultUserContactClient implements UserContactClient {

    private static final Logger log = LoggerFactory.getLogger(DefaultUserContactClient.class);
    static final String AUDIENCE = "user-service";
    static final String SCOPE = "users:read-contact";
    private static final Duration CACHE_TTL = Duration.ofMinutes(10);

    @ConfigProperty(name = "notification.user-service.url", defaultValue = "http://localhost:8081")
    String userServiceUrl;

    @Inject
    ServiceTokenManager serviceTokenManager;

    @Inject
    ObjectMapper objectMapper;

    private final HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
    private final ConcurrentHashMap<String, CachedEmail> cache = new ConcurrentHashMap<>();

    private record CachedEmail(String email, Instant expiresAt) {
    }

    @Override
    public Optional<String> findEmail(String userId) {
        if (userId == null || userId.isBlank()) {
            return Optional.empty();
        }
        String id = userId.trim();
        CachedEmail cached = cache.get(id);
        if (cached != null && cached.expiresAt().isAfter(Instant.now())) {
            return Optional.of(cached.email());
        }

        String url = userServiceUrl.replaceAll("/+$", "") + "/users/" + URLEncoder.encode(id, StandardCharsets.UTF_8) + "/contact";
        try {
            String token = serviceTokenManager.getServiceToken(AUDIENCE, Set.of(SCOPE));
            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(5))
                    .header("Authorization", "Bearer " + token)
                    .header("Accept", "application/json")
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                log.warn("User contact lookup for '{}' failed: HTTP {}", id, response.statusCode());
                return Optional.empty();
            }
            JsonNode email = objectMapper.readTree(response.body()).path("data").path("email");
            if (email.isMissingNode() || email.asText().isBlank()) {
                return Optional.empty();
            }
            cache.put(id, new CachedEmail(email.asText(), Instant.now().plus(CACHE_TTL)));
            return Optional.of(email.asText());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Optional.empty();
        } catch (Exception e) {
            log.warn("User contact lookup for '{}' failed: {}", id, e.getMessage());
            return Optional.empty();
        }
    }
}
