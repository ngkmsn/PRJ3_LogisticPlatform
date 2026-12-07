package com.logistics.shipment.service;

import com.logistics.shipment.eligibility.model.AssignmentCriteria;
import com.logistics.shipment.entity.Assignment;
import com.logistics.shipment.model.AssignmentStatus;
import com.logistics.shipment.repository.AssignmentRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class UnassignedRetryJobTest {

    private final AssignmentRepository repository = mock(AssignmentRepository.class);
    private final AssignmentService service = mock(AssignmentService.class);

    @Test
    @DisplayName("Retries with the same criteria the service builds for a first attempt")
    void usesServiceCriteria() {
        Assignment waiting = assignment("ord-1");
        AssignmentCriteria criteria = AssignmentCriteria.builder().orderId("ord-1").pickupLatitude(10.78).pickupLongitude(106.70).build();
        when(repository.findUnassignedForRetry(20)).thenReturn(List.of(waiting));
        when(service.criteriaFor(waiting)).thenReturn(criteria);
        when(service.autoAssignOrder(eq("ord-1"), any())).thenReturn(withStatus("ord-1", AssignmentStatus.ASSIGNED));

        new UnassignedRetryJob(repository, service, true, 20).retryUnassigned();

        verify(service).autoAssignOrder("ord-1", criteria);
    }

    @Test
    @DisplayName("One order failing does not stop the others from being retried")
    void continuesAfterAFailure() {
        when(repository.findUnassignedForRetry(20)).thenReturn(List.of(assignment("ord-bad"), assignment("ord-good")));
        when(service.autoAssignOrder(eq("ord-bad"), any())).thenThrow(new IllegalStateException("boom"));
        when(service.autoAssignOrder(eq("ord-good"), any())).thenReturn(withStatus("ord-good", AssignmentStatus.ASSIGNED));

        UnassignedRetryJob.Result result = new UnassignedRetryJob(repository, service, true, 20).retryUnassigned();

        assertThat(result.attempted()).isEqualTo(2);
        assertThat(result.assigned()).isEqualTo(1);
        assertThat(result.errors()).isEqualTo(1);
        verify(service).autoAssignOrder(eq("ord-good"), any());
    }

    @Test
    @DisplayName("The scheduled run does nothing when retry is disabled")
    void disabledDoesNothing() {
        new UnassignedRetryJob(repository, service, false, 20).scheduledRetry();

        verify(repository, never()).findUnassignedForRetry(anyInt());
        verifyNoInteractions(service);
    }

    private Assignment assignment(String orderId) {
        return withStatus(orderId, AssignmentStatus.UNASSIGNED);
    }

    private Assignment withStatus(String orderId, AssignmentStatus status) {
        Assignment a = new Assignment();
        a.setOrderId(orderId);
        a.setOrderNumber("NUM-" + orderId);
        a.setDeliveryAddress("12 Nguyen Hue, Quan 1");
        a.setTotalAmount(new BigDecimal("150000"));
        a.setStatus(status);
        return a;
    }
}
