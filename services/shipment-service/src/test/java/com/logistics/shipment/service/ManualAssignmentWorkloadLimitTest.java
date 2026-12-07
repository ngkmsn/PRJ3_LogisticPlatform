package com.logistics.shipment.service;

import com.logistics.common.security.JwtTokenProvider;
import com.logistics.common.security.Role;
import com.logistics.shipment.dto.ManualAssignDriverRequest;
import com.logistics.shipment.dto.ReassignDriverRequest;
import com.logistics.shipment.entity.Assignment;
import com.logistics.shipment.exception.DriverAtCapacityException;
import com.logistics.shipment.model.AssignmentStatus;
import com.logistics.shipment.publisher.DriverAssignedEventPublisher;
import com.logistics.shipment.repository.AssignmentRepository;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.mockito.InjectSpy;
import io.restassured.http.ContentType;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import static io.restassured.RestAssured.given;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.equalTo;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

/** Dispatchers follow the same 3-active-order limit as auto-assignment. */
@QuarkusTest
class ManualAssignmentWorkloadLimitTest {

    private static final String BUSY_DRIVER = "DRV-BUSY";
    private static final String FREE_DRIVER = "DRV-FREE";
    private static final String OLD_DRIVER = "DRV-OLD";

    @Inject
    AssignmentRepository assignmentRepository;

    @Inject
    AssignmentService assignmentService;

    @Inject
    JwtTokenProvider jwtTokenProvider;

    @InjectSpy
    DriverAssignedEventPublisher eventPublisher;

    private String dispatcherToken;

    @BeforeEach
    @Transactional
    void setUp() {
        assignmentRepository.deleteAll();
        dispatcherToken = "Bearer " + jwtTokenProvider.generateToken(
                "disp-1", "dispatcher", "disp@test.com", Role.DISPATCHER.name());

        // BUSY_DRIVER carries 3 orders: one waiting for pickup, one picked up, one on the way.
        persist("ORD-B1", AssignmentStatus.ASSIGNED, BUSY_DRIVER);
        persist("ORD-B2", AssignmentStatus.PICKED_UP, BUSY_DRIVER);
        persist("ORD-B3", AssignmentStatus.IN_TRANSIT, BUSY_DRIVER);
        // Finished work does not count.
        persist("ORD-B4", AssignmentStatus.DELIVERED, BUSY_DRIVER);

        // FREE_DRIVER has 2 active orders: one slot left.
        persist("ORD-F1", AssignmentStatus.ASSIGNED, FREE_DRIVER);
        persist("ORD-F2", AssignmentStatus.IN_TRANSIT, FREE_DRIVER);

        persist("ORD-WAITING", AssignmentStatus.UNASSIGNED, null);
        persist("ORD-FAILED", AssignmentStatus.FAILED, OLD_DRIVER);
    }

    @Test
    @DisplayName("Manual assign to a driver already carrying 3 orders is refused and changes nothing")
    void manualAssignRefusedAtCapacity() {
        assertThatThrownBy(() -> assignmentService.manualAssignDriver(
                dispatcherToken, "ORD-WAITING", new ManualAssignDriverRequest(BUSY_DRIVER)))
                .isInstanceOf(DriverAtCapacityException.class)
                .hasMessageContaining(BUSY_DRIVER)
                .hasMessageContaining("3 active orders");

        Assignment unchanged = committed("ORD-WAITING");
        assertThat(unchanged.getStatus()).isEqualTo(AssignmentStatus.UNASSIGNED);
        assertThat(unchanged.getDriverId()).isNull();
        verify(eventPublisher, never()).publishDriverAssigned(any(Assignment.class));
    }

    @Test
    @DisplayName("Manual assign to a driver with a free slot still works")
    void manualAssignAllowedBelowCapacity() {
        Assignment assigned = assignmentService.manualAssignDriver(
                dispatcherToken, "ORD-WAITING", new ManualAssignDriverRequest(FREE_DRIVER));

        assertThat(assigned.getStatus()).isEqualTo(AssignmentStatus.ASSIGNED);
        assertThat(assigned.getDriverId()).isEqualTo(FREE_DRIVER);
    }

    @Test
    @DisplayName("Reassigning a failed order to a driver at capacity is refused and keeps the order as it was")
    void reassignRefusedAtCapacity() {
        assertThatThrownBy(() -> assignmentService.reassignDriver(
                dispatcherToken, "ORD-FAILED", new ReassignDriverRequest(BUSY_DRIVER, "Customer asked again")))
                .isInstanceOf(DriverAtCapacityException.class);

        Assignment unchanged = committed("ORD-FAILED");
        assertThat(unchanged.getStatus()).isEqualTo(AssignmentStatus.FAILED);
        assertThat(unchanged.getDriverId()).isEqualTo(OLD_DRIVER);
    }

    @Test
    @DisplayName("Reassigning to a driver with a free slot still works")
    void reassignAllowedBelowCapacity() {
        Assignment reassigned = assignmentService.reassignDriver(
                dispatcherToken, "ORD-FAILED", new ReassignDriverRequest(FREE_DRIVER, "Customer asked again"));

        assertThat(reassigned.getStatus()).isEqualTo(AssignmentStatus.ASSIGNED);
        assertThat(reassigned.getDriverId()).isEqualTo(FREE_DRIVER);
    }

    @Test
    @DisplayName("The API answers 409 Conflict with a message the dispatcher can act on")
    void apiReturnsConflict() {
        given()
                .header("Authorization", dispatcherToken)
                .contentType(ContentType.JSON)
                .body(new ManualAssignDriverRequest(BUSY_DRIVER))
                .when()
                .post("/assignments/ORD-WAITING/manual-assign")
                .then()
                .statusCode(409)
                .body("success", equalTo(false))
                .body("message", containsString("3 active orders"));
    }

    private Assignment committed(String orderId) {
        return QuarkusTransaction.requiringNew().call(() -> assignmentRepository.findByOrderId(orderId).orElseThrow());
    }

    private void persist(String orderId, AssignmentStatus status, String driverId) {
        Instant now = Instant.now();
        Assignment a = new Assignment();
        a.setId(UUID.randomUUID().toString());
        a.setOrderId(orderId);
        a.setOrderNumber("NUM-" + orderId);
        a.setCustomerId("cust-1");
        a.setRecipientName("Recipient " + orderId);
        a.setRecipientPhone("0901234567");
        a.setDeliveryAddress("12 Nguyen Hue, Quan 1");
        a.setTotalAmount(new BigDecimal("180000.00"));
        a.setStatus(status);
        a.setDriverId(driverId);
        a.setAssignedAt(driverId != null ? now : null);
        a.setUnassignedAt(status == AssignmentStatus.UNASSIGNED ? now : null);
        a.setCreatedAt(now);
        a.setUpdatedAt(now);
        assignmentRepository.persist(a);
    }
}
