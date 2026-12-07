package com.logistics.shipment.eligibility.client;

import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.QuarkusTestProfile;
import io.quarkus.test.junit.TestProfile;
import jakarta.inject.Inject;
import org.eclipse.microprofile.config.Config;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The driver client reads {@code logistics.user-service.url}. It must follow USER_SERVICE_URL like
 * the other service URLs; otherwise, in containers, shipment-service keeps calling localhost and
 * finds no drivers for any order.
 */
@QuarkusTest
@TestProfile(DriverClientUrlConfigTest.UserServiceInContainer.class)
class DriverClientUrlConfigTest {

    public static class UserServiceInContainer implements QuarkusTestProfile {
        @Override
        public Map<String, String> getConfigOverrides() {
            return Map.of("USER_SERVICE_URL", "http://user-service:8081");
        }
    }

    @Inject
    Config config;

    @Test
    @DisplayName("USER_SERVICE_URL sets the URL the driver client calls")
    void driverClientFollowsUserServiceUrl() {
        assertThat(config.getValue("logistics.user-service.url", String.class))
                .isEqualTo("http://user-service:8081");
    }
}
