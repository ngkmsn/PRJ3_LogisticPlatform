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
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Orders only carry a text address. Auto-assignment must still rank drivers by their real distance
 * to the pickup hub (21.02702, 105.85611 in Hoan Kiem, Hanoi), not fall back to name order.
 */
@QuarkusTest
class RealDistanceAssignmentTest {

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
    @DisplayName("The driver nearest the pickup hub wins, even when another driver sorts first by id")
    void nearestDriverToHubWins() {
        // "drv-a-far" sorts first alphabetically; without real distance it would win the tie.
        EligibleDriver far = driver("drv-a-far", 21.0800, 105.7800);   // about 10 km from the hub (Bac Tu Liem)
        EligibleDriver near = driver("drv-z-near", 21.0275, 105.8565); // about 0.05 km from the hub
        when(driverClient.getCandidateDrivers(any(AssignmentCriteria.class))).thenReturn(List.of(far, near));

        String orderId = "ord-dist-" + UUID.randomUUID();
        Assignment result = assignmentService.autoAssignOrder(payload(orderId, "12 Hàng Bài, Hoàn Kiếm"));

        assertThat(result.getStatus()).isEqualTo(AssignmentStatus.ASSIGNED);
        assertThat(result.getDriverId()).isEqualTo("drv-z-near");

        ArgumentCaptor<AssignmentCriteria> criteria = ArgumentCaptor.forClass(AssignmentCriteria.class);
        verify(driverClient).getCandidateDrivers(criteria.capture());
        assertThat(criteria.getValue().getPickupLatitude()).isEqualTo(21.02702);
        assertThat(criteria.getValue().getPickupLongitude()).isEqualTo(105.85611);
    }

    @Test
    @DisplayName("The assignment stores the pickup hub and the geocoded delivery point")
    void storesPickupAndDeliveryPoints() {
        when(driverClient.getCandidateDrivers(any(AssignmentCriteria.class))).thenReturn(List.of());

        String orderId = "ord-geo-" + UUID.randomUUID();
        assignmentService.autoAssignOrder(payload(orderId, "45 Kim Mã, Ba Đình"));

        Assignment stored = assignmentRepository.findByOrderId(orderId).orElseThrow();
        assertThat(stored.getPickupAddress()).isEqualTo("Số 1 Tràng Tiền, Hoàn Kiếm, Hà Nội");
        assertThat(stored.getPickupLatitude()).isEqualTo(21.02702);
        assertThat(stored.getPickupLongitude()).isEqualTo(105.85611);
        // The test profile uses the offline MOCK provider, which approximates by district.
        assertThat(stored.getDeliveryLatitude()).isNotNull();
        assertThat(stored.getDeliveryLongitude()).isNotNull();
        assertThat(stored.getDeliveryGeocodeSource()).isEqualTo("MOCK");
    }

    private OrderCreatedPayload payload(String orderId, String address) {
        return new OrderCreatedPayload(orderId, "ORD-" + orderId.substring(0, 12), "cust-1", "Nguyen Van Khach",
                "0988776655", address, OrderStatus.PENDING, BigDecimal.valueOf(180000), "demo", Instant.now());
    }

    private EligibleDriver driver(String id, double lat, double lon) {
        return new EligibleDriver(id, "user-" + id, "Driver " + id, "0911223344", "MOTORBIKE", "59B-00001",
                DriverAvailability.AVAILABLE, "ACTIVE", lat, lon, Instant.now());
    }
}
