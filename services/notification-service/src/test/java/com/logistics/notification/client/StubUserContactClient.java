package com.logistics.notification.client;

import jakarta.enterprise.context.ApplicationScoped;

import java.util.Map;
import java.util.Optional;

/**
 * Test replacement for DefaultUserContactClient (a @DefaultBean), so tests never call user-service.
 * Only used when a test runs with notification.delivery.mode=EMAIL.
 */
@ApplicationScoped
public class StubUserContactClient implements UserContactClient {

    static final Map<String, String> EMAILS = Map.of("cust-email-1", "customer@logistics.com");

    @Override
    public Optional<String> findEmail(String userId) {
        return Optional.ofNullable(EMAILS.get(userId));
    }
}
