package com.logistics.shipment.security;

import com.logistics.shipment.eligibility.client.DriverClient;
import com.logistics.shipment.eligibility.model.EligibleDriver;
import com.logistics.shipment.entity.Assignment;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.Optional;

/**
 * Decides whether a logged-in driver is the one an assignment belongs to.
 *
 * An assignment stores the driver's profile id, while the token carries the user id, so the user
 * id is resolved to the profile id through user-service. Assignments that store the user id
 * directly are still accepted.
 */
@ApplicationScoped
public class AssignedDriverCheck {

    private static final Logger log = LoggerFactory.getLogger(AssignedDriverCheck.class);

    private final DriverClient driverClient;

    @Inject
    public AssignedDriverCheck(DriverClient driverClient) {
        this.driverClient = driverClient;
    }

    public boolean isAssignedDriver(String userId, Assignment assignment) {
        String assignedDriverId = assignment.getDriverId();
        if (assignedDriverId == null || userId == null) {
            return false;
        }
        if (assignedDriverId.equalsIgnoreCase(userId)) {
            return true;
        }
        String profileId = resolveProfileId(userId);
        return profileId != null && assignedDriverId.equalsIgnoreCase(profileId);
    }

    private String resolveProfileId(String userId) {
        try {
            Optional<EligibleDriver> driver = driverClient.findDriverByUserId(userId);
            if (driver.isEmpty()) {
                driver = driverClient.findDriverById(userId);
            }
            return driver.map(EligibleDriver::getDriverId).orElse(null);
        } catch (RuntimeException e) {
            log.warn("Could not resolve the driver profile of user '{}': {}", userId, e.getMessage());
            return null;
        }
    }
}
