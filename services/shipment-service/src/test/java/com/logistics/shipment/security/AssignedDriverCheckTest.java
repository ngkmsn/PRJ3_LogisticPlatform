package com.logistics.shipment.security;

import com.logistics.shipment.eligibility.client.DriverClient;
import com.logistics.shipment.eligibility.model.EligibleDriver;
import com.logistics.shipment.entity.Assignment;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AssignedDriverCheckTest {

    private final DriverClient driverClient = mock(DriverClient.class);
    private final AssignedDriverCheck check = new AssignedDriverCheck(driverClient);

    private static Assignment assignedTo(String driverId) {
        Assignment a = new Assignment();
        a.setDriverId(driverId);
        return a;
    }

    private static EligibleDriver profile(String driverId, String userId) {
        EligibleDriver d = new EligibleDriver();
        d.setDriverId(driverId);
        d.setUserId(userId);
        return d;
    }

    @Test
    void assignmentStoresTheDriverProfileId_loginUserIdIsResolvedToIt() {
        when(driverClient.findDriverByUserId("user-1")).thenReturn(Optional.of(profile("drv-1", "user-1")));

        assertThat(check.isAssignedDriver("user-1", assignedTo("drv-1"))).isTrue();
    }

    @Test
    void assignmentStoresTheUserIdDirectly() {
        assertThat(check.isAssignedDriver("user-1", assignedTo("USER-1"))).isTrue();
    }

    @Test
    void anotherDriversAssignmentIsRejected() {
        when(driverClient.findDriverByUserId("user-2")).thenReturn(Optional.of(profile("drv-2", "user-2")));

        assertThat(check.isAssignedDriver("user-2", assignedTo("drv-1"))).isFalse();
    }

    @Test
    void unassignedOrUnresolvableDriverIsRejected() {
        when(driverClient.findDriverByUserId("user-3")).thenThrow(new IllegalStateException("user-service down"));

        assertThat(check.isAssignedDriver("user-3", assignedTo("drv-1"))).isFalse();
        assertThat(check.isAssignedDriver("user-3", assignedTo(null))).isFalse();
    }
}
