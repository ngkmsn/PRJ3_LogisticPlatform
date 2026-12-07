package com.logistics.shipment.service;

import com.logistics.common.model.DriverAvailability;
import com.logistics.common.model.OrderStatus;
import com.logistics.shipment.dto.OrderCreatedPayload;
import com.logistics.shipment.eligibility.client.DriverClient;
import com.logistics.shipment.eligibility.model.AssignmentCriteria;
import com.logistics.shipment.eligibility.model.EligibleDriver;
import com.logistics.shipment.entity.Assignment;
import com.logistics.shipment.model.AssignmentStatus;
import com.logistics.shipment.repository.AssignmentRepository;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@QuarkusTest
class UnassignedRetryJobIntegrationTest {

    @Inject
    UnassignedRetryJob retryJob;

    @Inject
    AssignmentService assignmentService;

    @Inject
    AssignmentRepository assignmentRepository;

    @InjectMock
    DriverClient driverClient;

    @BeforeEach
    @Transactional
    void setUp() {
        assignmentRepository.deleteAll();
    }

    @Test
    @DisplayName("An order left UNASSIGNED is assigned once a driver becomes available")
    void assignsWaitingOrderWhenDriverAppears() {
        String orderId = "ord-retry-" + UUID.randomUUID();
        when(driverClient.getCandidateDrivers(any(AssignmentCriteria.class))).thenReturn(List.of());
        Assignment first = assignmentService.autoAssignOrder(payload(orderId));
        assertThat(first.getStatus()).isEqualTo(AssignmentStatus.UNASSIGNED);

        when(driverClient.getCandidateDrivers(any(AssignmentCriteria.class)))
                .thenReturn(List.of(driver("drv-retry-1")));

        UnassignedRetryJob.Result result = retryJob.retryUnassigned();

        assertThat(result.attempted()).isEqualTo(1);
        assertThat(result.assigned()).isEqualTo(1);
        Assignment after = committed(orderId);
        assertThat(after.getStatus()).isEqualTo(AssignmentStatus.ASSIGNED);
        assertThat(after.getDriverId()).isEqualTo("drv-retry-1");
        assertThat(after.getUnassignedReason()).isNull();
    }

    @Test
    @DisplayName("An order stays UNASSIGNED while there is still no driver, and is counted as still waiting")
    void keepsWaitingWhenNoDriver() {
        String orderId = "ord-retry-" + UUID.randomUUID();
        when(driverClient.getCandidateDrivers(any(AssignmentCriteria.class))).thenReturn(List.of());
        assignmentService.autoAssignOrder(payload(orderId));

        UnassignedRetryJob.Result result = retryJob.retryUnassigned();

        assertThat(result.attempted()).isEqualTo(1);
        assertThat(result.assigned()).isZero();
        assertThat(result.stillWaiting()).isEqualTo(1);
        assertThat(committed(orderId).getStatus()).isEqualTo(AssignmentStatus.UNASSIGNED);
    }

    @Test
    @Transactional
    @DisplayName("Retry candidates are UNASSIGNED orders only, longest-waiting first, capped at the batch size")
    void retryQueueIsOldestFirstAndCapped() {
        Instant now = Instant.now();
        persist("ord-new", AssignmentStatus.UNASSIGNED, now.minus(1, ChronoUnit.MINUTES));
        persist("ord-old", AssignmentStatus.UNASSIGNED, now.minus(30, ChronoUnit.MINUTES));
        persist("ord-mid", AssignmentStatus.UNASSIGNED, now.minus(10, ChronoUnit.MINUTES));
        persist("ord-failed", AssignmentStatus.FAILED, now.minus(60, ChronoUnit.MINUTES));
        persist("ord-assigned", AssignmentStatus.ASSIGNED, now.minus(60, ChronoUnit.MINUTES));

        List<String> queue = assignmentRepository.findUnassignedForRetry(2).stream()
                .map(Assignment::getOrderId).toList();

        assertThat(queue).containsExactly("ord-old", "ord-mid");
    }

    /** Reads what was committed, in a fresh transaction, not an instance cached by an earlier read. */
    private Assignment committed(String orderId) {
        return QuarkusTransaction.requiringNew().call(() -> assignmentRepository.findByOrderId(orderId).orElseThrow());
    }

    private OrderCreatedPayload payload(String orderId) {
        return new OrderCreatedPayload(
                orderId,
                "ORD-" + orderId.substring(0, 8),
                "cust-" + UUID.randomUUID(),
                "Nguyen Van Khach",
                "0988776655",
                "10.7769, 106.7009",
                OrderStatus.PENDING,
                BigDecimal.valueOf(180000.00),
                "Giao nhanh",
                Instant.now()
        );
    }

    private EligibleDriver driver(String driverId) {
        return new EligibleDriver(
                driverId, "user-" + driverId, "Driver Retry", "0911223344", "MOTORBIKE", "59B-56789",
                DriverAvailability.AVAILABLE, "ACTIVE", 10.7800, 106.7000, Instant.now()
        );
    }

    private void persist(String orderId, AssignmentStatus status, Instant unassignedAt) {
        Assignment a = new Assignment();
        a.setId(UUID.randomUUID().toString());
        a.setOrderId(orderId);
        a.setOrderNumber("NUM-" + orderId);
        a.setCustomerId("cust-001");
        a.setRecipientName("Nguyen Van Recipient");
        a.setRecipientPhone("0987654321");
        a.setDeliveryAddress("789 Dien Bien Phu, Binh Thanh, TP.HCM");
        a.setTotalAmount(new BigDecimal("200000.00"));
        a.setStatus(status);
        a.setUnassignedAt(unassignedAt);
        a.setCreatedAt(unassignedAt);
        a.setUpdatedAt(unassignedAt);
        assignmentRepository.persist(a);
    }
}
