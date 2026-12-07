package com.logistics.shipment.service;

import com.logistics.shipment.eligibility.model.AssignmentCriteria;
import com.logistics.shipment.entity.Assignment;
import com.logistics.shipment.model.AssignmentStatus;
import com.logistics.shipment.repository.AssignmentRepository;
import io.quarkus.scheduler.Scheduled;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;

/**
 * Offers UNASSIGNED orders to drivers again on a timer.
 *
 * Auto-assignment runs once, when OrderCreated arrives. If no driver was eligible or all were at
 * their workload limit at that moment, the order used to wait until an operator assigned it by
 * hand. This job reruns the same selection for those orders, longest-waiting first, so they are
 * picked up as soon as a driver goes on duty or finishes a delivery. Each order runs in its own
 * transaction (through {@link AssignmentService#autoAssignOrder(String, AssignmentCriteria)}), and a
 * successful assignment publishes DRIVER_ASSIGNED exactly as the first attempt would.
 *
 * FAILED orders are left to operations: they need a decision, not just another try.
 */
@ApplicationScoped
public class UnassignedRetryJob {

    private static final Logger log = LoggerFactory.getLogger(UnassignedRetryJob.class);

    /** Outcome of one retry pass. */
    public record Result(int attempted, int assigned, int stillWaiting, int errors) {
        static final Result EMPTY = new Result(0, 0, 0, 0);
    }

    AssignmentRepository assignmentRepository;
    AssignmentService assignmentService;
    boolean enabled;
    int batchSize;

    @Inject
    public UnassignedRetryJob(
            AssignmentRepository assignmentRepository,
            AssignmentService assignmentService,
            @ConfigProperty(name = "logistics.assignment.retry.enabled", defaultValue = "true") boolean enabled,
            @ConfigProperty(name = "logistics.assignment.retry.batch-size", defaultValue = "20") int batchSize) {
        this.assignmentRepository = assignmentRepository;
        this.assignmentService = assignmentService;
        this.enabled = enabled;
        this.batchSize = batchSize;
    }

    @Scheduled(
            every = "${logistics.assignment.retry.interval:30s}",
            delayed = "${logistics.assignment.retry.initial-delay:30s}",
            concurrentExecution = Scheduled.ConcurrentExecution.SKIP
    )
    void scheduledRetry() {
        if (!enabled) {
            return;
        }
        retryUnassigned();
    }

    /** Runs one pass over the waiting orders. Public so operations tooling and tests can trigger it. */
    public Result retryUnassigned() {
        List<Assignment> waiting = assignmentRepository.findUnassignedForRetry(batchSize);
        if (waiting.isEmpty()) {
            return Result.EMPTY;
        }

        int assigned = 0;
        int stillWaiting = 0;
        int errors = 0;
        for (Assignment candidate : waiting) {
            String orderId = candidate.getOrderId();
            try {
                Assignment outcome = assignmentService.autoAssignOrder(orderId, criteriaFor(candidate));
                if (outcome != null && outcome.getStatus() == AssignmentStatus.ASSIGNED) {
                    assigned++;
                    log.info("Unassigned retry: order '{}' assigned to driver '{}'", orderId, outcome.getDriverId());
                } else {
                    stillWaiting++;
                }
            } catch (RuntimeException e) {
                errors++;
                log.warn("Unassigned retry: order '{}' could not be retried: {}", orderId, e.getMessage());
            }
        }

        Result result = new Result(waiting.size(), assigned, stillWaiting, errors);
        log.info("Unassigned retry pass: attempted={}, assigned={}, stillWaiting={}, errors={}",
                result.attempted(), result.assigned(), result.stillWaiting(), result.errors());
        return result;
    }

    /** Same criteria the first attempt builds from OrderCreated (pickup falls back to the delivery address). */
    private static AssignmentCriteria criteriaFor(Assignment assignment) {
        return AssignmentCriteria.builder()
                .orderId(assignment.getOrderId())
                .orderNumber(assignment.getOrderNumber())
                .pickupLocation(assignment.getDeliveryAddress())
                .deliveryAddress(assignment.getDeliveryAddress())
                .totalAmount(assignment.getTotalAmount())
                .build();
    }
}
