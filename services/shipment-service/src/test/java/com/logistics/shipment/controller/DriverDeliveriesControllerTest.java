package com.logistics.shipment.controller;

import com.logistics.common.security.JwtTokenProvider;
import com.logistics.common.security.Role;
import com.logistics.shipment.entity.Assignment;
import com.logistics.shipment.entity.AssignmentHistory;
import com.logistics.shipment.model.AssignmentActionType;
import com.logistics.shipment.model.AssignmentStatus;
import com.logistics.shipment.repository.AssignmentHistoryRepository;
import com.logistics.shipment.repository.AssignmentRepository;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;

@QuarkusTest
class DriverDeliveriesControllerTest {

    private static final String PATH = "/api/shipments/assignments/my-deliveries";

    @Inject
    JwtTokenProvider jwtTokenProvider;

    @Inject
    AssignmentRepository assignmentRepository;

    @Inject
    AssignmentHistoryRepository historyRepository;

    private String driver1Token;
    private String driver2Token;
    private String customerToken;

    private final String driver1Id = "drv-dlv-1";
    private final String driver2Id = "drv-dlv-2";

    private final Instant base = Instant.now().truncatedTo(ChronoUnit.MILLIS).minus(1, ChronoUnit.HOURS);

    @BeforeEach
    @Transactional
    void setUp() {
        historyRepository.deleteAll();
        assignmentRepository.deleteAll();

        driver1Token = "Bearer " + jwtTokenProvider.generateToken(
                driver1Id, "driver1", "driver1@logistics.com", Role.DRIVER.name());
        driver2Token = "Bearer " + jwtTokenProvider.generateToken(
                driver2Id, "driver2", "driver2@logistics.com", Role.DRIVER.name());
        customerToken = "Bearer " + jwtTokenProvider.generateToken(
                "cust-dlv-1", "customer1", "cust@logistics.com", Role.CUSTOMER.name());
    }

    private Assignment assignment(String orderId, String driverId, AssignmentStatus status) {
        Instant now = Instant.now();
        Assignment a = new Assignment();
        a.setId(UUID.randomUUID().toString());
        a.setOrderId(orderId);
        a.setOrderNumber("NUM-" + orderId);
        a.setCustomerId("cust-001");
        a.setDeliveryAddress("12 Tran Hung Dao, Hanoi");
        a.setTotalAmount(new BigDecimal("150000.00"));
        a.setStatus(status);
        a.setDriverId(driverId);
        a.setAssignedAt(now);
        a.setCreatedAt(now);
        a.setUpdatedAt(now);
        assignmentRepository.persist(a);
        return a;
    }

    private void history(Assignment a, String prev, String next, AssignmentActionType type,
                         String reason, Instant at) {
        historyRepository.persist(new AssignmentHistory(
                UUID.randomUUID().toString(), a.getOrderId(), a.getId(), prev, next, type, reason, next, at));
    }

    @Test
    @DisplayName("a delivered order is listed with its pickup time and amount")
    void deliveredOrderIsListed() {
        QuarkusTransaction.requiringNew().run(() -> {
        Assignment a = assignment("ORD-D1", driver1Id, AssignmentStatus.DELIVERED);
        history(a, null, driver1Id, AssignmentActionType.PICKUP, null, base);
        history(a, null, driver1Id, AssignmentActionType.DELIVER, null, base.plusSeconds(600));
        });

        given().header("Authorization", driver1Token).contentType(ContentType.JSON)
                .when().get(PATH)
                .then().statusCode(200)
                .body("data.content", hasSize(1))
                .body("data.totalElements", equalTo(1))
                .body("data.content[0].orderId", equalTo("ORD-D1"))
                .body("data.content[0].orderNumber", equalTo("NUM-ORD-D1"))
                .body("data.content[0].deliveryAddress", equalTo("12 Tran Hung Dao, Hanoi"))
                .body("data.content[0].outcome", equalTo("DELIVERED"))
                .body("data.content[0].finishedAt", notNullValue())
                .body("data.content[0].pickedUpAt", notNullValue())
                .body("data.content[0].totalAmount", equalTo(150000.0f));
    }

    @Test
    @DisplayName("a failure stays with the original driver after reassignment")
    void reassignedFailureStaysWithOldDriver() {
        QuarkusTransaction.requiringNew().run(() -> {
        Assignment a = assignment("ORD-D2", driver2Id, AssignmentStatus.DELIVERED);
        history(a, null, driver1Id, AssignmentActionType.PICKUP, null, base);
        history(a, null, driver1Id, AssignmentActionType.DELIVERY_FAILED,
                "CUSTOMER_UNAVAILABLE - Khach khong nghe may", base.plusSeconds(600));
        history(a, driver1Id, driver2Id, AssignmentActionType.REASSIGN, "retry", base.plusSeconds(1200));
        history(a, null, driver2Id, AssignmentActionType.DELIVER, null, base.plusSeconds(1800));
        });

        given().header("Authorization", driver1Token).contentType(ContentType.JSON)
                .when().get(PATH)
                .then().statusCode(200)
                .body("data.content", hasSize(1))
                .body("data.content[0].outcome", equalTo("FAILED"))
                .body("data.content[0].failureReason", equalTo("CUSTOMER_UNAVAILABLE"))
                .body("data.content[0].failureNotes", equalTo("Khach khong nghe may"))
                .body("data.content[0].pickedUpAt", equalTo(base.toString()));

        given().header("Authorization", driver2Token).contentType(ContentType.JSON)
                .when().get(PATH)
                .then().statusCode(200)
                .body("data.content", hasSize(1))
                .body("data.content[0].outcome", equalTo("DELIVERED"));
    }

    @Test
    @DisplayName("outcome filter returns only the requested outcome")
    void outcomeFilter() {
        QuarkusTransaction.requiringNew().run(() -> {
        Assignment ok = assignment("ORD-D3", driver1Id, AssignmentStatus.DELIVERED);
        history(ok, null, driver1Id, AssignmentActionType.DELIVER, null, base);
        Assignment bad = assignment("ORD-D4", driver1Id, AssignmentStatus.FAILED);
        history(bad, null, driver1Id, AssignmentActionType.DELIVERY_FAILED, "DAMAGED", base.plusSeconds(60));
        });

        given().header("Authorization", driver1Token).queryParam("outcome", "FAILED")
                .when().get(PATH)
                .then().statusCode(200)
                .body("data.content", hasSize(1))
                .body("data.content[0].orderId", equalTo("ORD-D4"))
                .body("data.content[0].failureReason", equalTo("DAMAGED"));

        given().header("Authorization", driver1Token)
                .when().get(PATH)
                .then().statusCode(200)
                .body("data.content", hasSize(2))
                .body("data.content[0].orderId", equalTo("ORD-D4"));
    }

    @Test
    @DisplayName("every route prefix the gateway and clients use serves my-deliveries")
    void allRoutePrefixesServeTheEndpoint() {
        for (String prefix : new String[]{"/assignments", "/api/assignments", "/shipments/assignments"}) {
            given().header("Authorization", driver1Token)
                    .when().get(prefix + "/my-deliveries")
                    .then().statusCode(200);
        }
    }

    @Test
    @DisplayName("a customer is forbidden")
    void customerIsForbidden() {
        given().header("Authorization", customerToken)
                .when().get(PATH)
                .then().statusCode(403);
    }
}
