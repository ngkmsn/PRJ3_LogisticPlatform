package com.logistics.user.controller;

import com.logistics.common.security.JwtTokenProvider;
import com.logistics.common.security.ServiceTokenManager;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.nullValue;

/**
 * GET /users/{id}/contact lets another service (notification-service) read a user's email.
 * It must accept only SERVICE tokens for user-service with the users:read-contact scope.
 */
@QuarkusTest
class UserContactEndpointTest {

    private static final String SECRET = "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970";
    private static final String CUSTOMER_ID = "00000000-0000-0000-0000-000000000004";

    @Inject
    JwtTokenProvider jwtTokenProvider;

    private String serviceToken(String audience, String scope) {
        return "Bearer " + new ServiceTokenManager("notification-service", SECRET, "logistics-platform")
                .getServiceToken(audience, Set.of(scope));
    }

    @Test
    @DisplayName("A service with users:read-contact gets the user's email and username, nothing more")
    void serviceReadsContact() {
        given()
                .header("Authorization", serviceToken("user-service", UserController.CONTACT_SCOPE))
                .when()
                .get("/users/" + CUSTOMER_ID + "/contact")
                .then()
                .statusCode(200)
                .body("data.id", equalTo(CUSTOMER_ID))
                .body("data.username", equalTo("customer"))
                .body("data.email", equalTo("customer@logistics.com"))
                .body("data.role", equalTo("CUSTOMER"))
                .body("data.passwordHash", nullValue())
                .body("data.status", nullValue());
    }

    @Test
    @DisplayName("A customer's own user token is refused")
    void userTokenRefused() {
        String customerToken = "Bearer " + jwtTokenProvider.generateToken(
                CUSTOMER_ID, "customer", "customer@logistics.com", "CUSTOMER");
        given().header("Authorization", customerToken)
                .when().get("/users/" + CUSTOMER_ID + "/contact")
                .then().statusCode(401);
    }

    @Test
    @DisplayName("Even an admin user token is refused: this endpoint is for services only")
    void adminTokenRefused() {
        String adminToken = "Bearer " + jwtTokenProvider.generateToken(
                "00000000-0000-0000-0000-000000000001", "admin", "admin@logistics.com", "ADMIN");
        given().header("Authorization", adminToken)
                .when().get("/users/" + CUSTOMER_ID + "/contact")
                .then().statusCode(401);
    }

    @Test
    @DisplayName("A service token issued for another service is refused")
    void wrongAudienceRefused() {
        given().header("Authorization", serviceToken("order-service", UserController.CONTACT_SCOPE))
                .when().get("/users/" + CUSTOMER_ID + "/contact")
                .then().statusCode(403);
    }

    @Test
    @DisplayName("No token at all is refused")
    void anonymousRefused() {
        given().when().get("/users/" + CUSTOMER_ID + "/contact").then().statusCode(401);
    }

    @Test
    @DisplayName("An unknown user id answers 404")
    void unknownUser() {
        given()
                .header("Authorization", serviceToken("user-service", UserController.CONTACT_SCOPE))
                .when().get("/users/does-not-exist/contact")
                .then().statusCode(404);
    }
}
