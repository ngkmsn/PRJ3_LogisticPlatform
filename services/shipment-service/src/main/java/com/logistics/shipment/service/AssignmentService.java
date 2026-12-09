package com.logistics.shipment.service;

import com.logistics.shipment.dto.CreateAssignmentRequest;
import com.logistics.shipment.dto.OrderCreatedPayload;
import com.logistics.shipment.eligibility.model.AssignmentCriteria;
import com.logistics.shipment.entity.Assignment;
import com.logistics.shipment.exception.DuplicateAssignmentException;

import java.util.Optional;

public interface AssignmentService {

    /**
     * Initiates assignment workflow upon receiving an OrderCreated event.
     * Enforces idempotency: if an assignment for the given orderId already exists,
     * returns the existing assignment without duplicating.
     *
     * @param payload valid order created details
     * @return newly created or existing Assignment
     */
    Assignment initiateAssignment(OrderCreatedPayload payload);

    /**
     * Creates and persists a new Assignment record explicitly linked with a chosen driver (PB-031).
     * Enforces strict single active assignment constraint per order:
     * - Returns existing assignment if already assigned to the same driver (idempotent).
     * - Updates existing PENDING/SEARCHING_DRIVER assignment to ASSIGNED.
     * - Throws {@link DuplicateAssignmentException} if already assigned to a different driver.
     *
     * @param request valid assignment creation request with order and driver details
     * @return persisted Assignment with ASSIGNED status and assignedAt timestamp
     * @throws DuplicateAssignmentException if active assignment conflict occurs
     */
    Assignment createAssignment(CreateAssignmentRequest request);

    /**
     * Assigns a driver to an existing assignment record identified by orderId.
     * Sets status to ASSIGNED and records assignedAt timestamp.
     *
     * @param orderId  order identifier
     * @param driverId driver identifier
     * @return updated Assignment
     * @throws DuplicateAssignmentException if order is already assigned to another driver
     */
    Assignment assignDriver(String orderId, String driverId);

    /**
     * Executes the end-to-end auto assignment workflow for an order (PB-030 / PB-031).
     * Integrates eligibility pipeline, ranking, best driver selection, and atomic persistence.
     *
     * @param orderId  order identifier
     * @param criteria assignment criteria for evaluating and ranking candidate drivers
     * @return updated Assignment with status ASSIGNED and driverId, or SEARCHING_DRIVER if none match
     */
    Assignment autoAssignOrder(String orderId, AssignmentCriteria criteria);

    /**
     * Assignment criteria for an existing assignment: its pickup point (address and coordinates,
     * so driver distance is real) and its delivery address. Used by the first auto-assignment
     * and by every retry, so both rank drivers the same way.
     */
    AssignmentCriteria criteriaFor(Assignment assignment);

    /**
     * Overload helper to automatically execute auto-assignment directly from an {@link OrderCreatedPayload}.
     *
     * @param payload order created payload
     * @return updated Assignment
     */
    Assignment autoAssignOrder(OrderCreatedPayload payload);

    Optional<Assignment> findByOrderId(String orderId);

    Optional<Assignment> findById(String id);

    /**
     * Retrieves paginated list of unassigned orders awaiting operations triage (PB-034).
     * Requires authentication and DISPATCHER or ADMIN role.
     *
     * @param authHeader Bearer token
     * @param page       0-based page number
     * @param size       page size
     * @param status     filter status (default UNASSIGNED)
     * @param sort       sorting order (e.g. oldest_first, newest_first)
     * @return PagedResponse of UnassignedOrderDto
     */
    com.logistics.shipment.dto.PagedResponse<com.logistics.shipment.dto.UnassignedOrderDto> getUnassignedOrders(
            String authHeader, int page, int size, String status, String sort);

    /**
     * Retrieves details of a specific unassigned order by orderId (PB-034).
     *
     * @param authHeader Bearer token
     * @param orderId    order identifier
     * @return UnassignedOrderDto
     */
    com.logistics.shipment.dto.UnassignedOrderDto getUnassignedOrderDetail(String authHeader, String orderId);

    /**
     * Manually assigns a driver to an unassigned order by operations personnel (PB-035).
     * Validates that the caller has DISPATCHER or ADMIN role, the order is unassigned,
     * the driver is valid and available, marks assignment source as MANUAL, records assignedBy,
     * and broadcasts a DRIVER_ASSIGNED event.
     *
     * @param authHeader Bearer token
     * @param orderId    order identifier
     * @param request    manual assign driver request containing driverId and notes
     * @return updated Assignment
     */
    Assignment manualAssignDriver(String authHeader, String orderId, com.logistics.shipment.dto.ManualAssignDriverRequest request);

    /**
     * Reassigns an order from its current driver to a new driver by operations personnel (PB-036).
     * Validates that the caller has DISPATCHER or ADMIN role, the order currently has an active assignment,
     * order status is not final/cancelled/failed, the new driver is different and available,
     * records previous driver and reassign reason, updates workload, and broadcasts DRIVER_REASSIGNED.
     *
     * @param authHeader Bearer token
     * @param orderId    order identifier
     * @param request    reassign driver request containing newDriverId, reason, and notes
     * @return updated Assignment
     */
    Assignment reassignDriver(String authHeader, String orderId, com.logistics.shipment.dto.ReassignDriverRequest request);

    /**
     * Retrieves chronological assignment and reassignment history for an order (PB-037).
     * Requires authentication with DISPATCHER or ADMIN role.
     *
     * @param authHeader Bearer token
     * @param orderId    order identifier
     * @return list of AssignmentHistoryDto sorted by createdAt ascending
     */
    java.util.List<com.logistics.shipment.dto.AssignmentHistoryDto> getAssignmentHistory(String authHeader, String orderId);

    /**
     * Retrieves paged list of orders assigned to the currently authenticated driver (PB-038).
     * Validates that caller has DRIVER role, resolves driver identity securely from token,
     * and strictly returns only assignments belonging to this driver.
     *
     * @param authHeader Bearer token
     * @param page       zero-based page index
     * @param size       page size
     * @param status     optional assignment status filter
     * @return paged response of DriverOrderDto
     */
    /**
     * Lists the calling driver's finished deliveries (delivered or failed), newest first,
     * derived from assignment history so failures survive reassignment.
     *
     * @param outcome optional filter: DELIVERED or FAILED
     */
    com.logistics.shipment.dto.PagedResponse<com.logistics.shipment.dto.DriverDeliveryDto> getDriverDeliveries(
            String authHeader, int page, int size, String outcome);

    com.logistics.shipment.dto.PagedResponse<com.logistics.shipment.dto.DriverOrderDto> getDriverAssignedOrders(
            String authHeader,
            int page,
            int size,
            String status);

    /**
     * Confirms that the assigned driver has picked up the package at the pickup location (PB-039).
     * Validates that the caller has DRIVER role, is the currently assigned driver for the order,
     * the order is in ASSIGNED status (or already PICKED_UP for idempotent handling),
     * transitions status to PICKED_UP, records pickup timestamp and notes, logs audit history,
     * and broadcasts ORDER_PICKED_UP domain event.
     *
     * @param authHeader Bearer token
     * @param orderId    order identifier
     * @param request    confirm pickup request with optional notes
     * @return updated Assignment
     */
    Assignment confirmPickup(
            String authHeader,
            String orderId,
            com.logistics.shipment.dto.ConfirmPickupRequest request);

    /**
     * Confirms that the assigned driver has started transit/delivery towards destination (PB-040).
     * Validates that the caller has DRIVER role, is the currently assigned driver for the order,
     * the order is in PICKED_UP status (or already IN_TRANSIT for idempotent handling),
     * transitions status to IN_TRANSIT, records transit timestamp and notes, logs audit history,
     * and broadcasts ORDER_IN_TRANSIT domain event.
     *
     * @param authHeader Bearer token
     * @param orderId    order identifier
     * @param request    start transit request with optional notes
     * @return updated Assignment
     */
    Assignment startTransit(
            String authHeader,
            String orderId,
            com.logistics.shipment.dto.StartTransitRequest request);

    /**
     * Confirms that the assigned driver has successfully delivered the order to the recipient (PB-041).
     * Validates that the caller has DRIVER role, is the currently assigned driver for the order,
     * the order is in IN_TRANSIT status (or already DELIVERED for idempotent handling),
     * transitions status to DELIVERED, records delivered_at timestamp, delivery notes, proof of delivery,
     * logs audit history (DELIVER), and broadcasts ORDER_DELIVERED domain event.
     *
     * @param authHeader Bearer token
     * @param orderId    order identifier
     * @param request    confirm delivery request with optional notes and proof of delivery
     * @return updated Assignment
     */
    Assignment confirmDelivery(
            String authHeader,
            String orderId,
            com.logistics.shipment.dto.ConfirmDeliveryRequest request);

    /**
     * Reports that delivery of the order has failed (PB-042).
     * Validates that the caller has DRIVER role, is the currently assigned driver for the order,
     * the failure reason is non-empty, and the order is in an active delivery status
     * (IN_TRANSIT or PICKED_UP, or already FAILED for idempotent handling).
     * Transitions status to FAILED, records failed_at timestamp, failure_reason, failure_notes,
     * logs audit history (DELIVERY_FAILED), and broadcasts ORDER_FAILED domain event.
     *
     * @param authHeader Bearer token
     * @param orderId    order identifier
     * @param request    report delivery failure request with required failure reason
     * @return updated Assignment
     */
    Assignment reportDeliveryFailure(
            String authHeader,
            String orderId,
            com.logistics.shipment.dto.ReportDeliveryFailureRequest request);

    /**
     * Retrieves a paginated list of orders currently in FAILED status for Operations review (PB-043).
     * Validates that the caller has Operations role (ADMIN or DISPATCHER).
     *
     * @param authHeader Bearer token
     * @param page       zero-based page index
     * @param size       page size
     * @param sort       sort order ("newest_first", "oldest_first")
     * @return paginated response containing failed orders with failure reasons and timestamps
     */
    com.logistics.shipment.dto.PagedResponse<com.logistics.shipment.dto.FailedOrderDto> getFailedOrders(
            String authHeader,
            int page,
            int size,
            String sort);

    /**
     * Retrieves detailed information of a specific FAILED order for Operations review (PB-043).
     * Validates that the caller has Operations role (ADMIN or DISPATCHER).
     *
     * @param authHeader Bearer token
     * @param orderId    order identifier
     * @return failed order details including failure reasons, notes, previous driver, and timestamps
     */
    com.logistics.shipment.dto.FailedOrderDto getFailedOrderDetail(
            String authHeader,
            String orderId);

    /**
     * Retrieves paginated actionable orders requiring Operations intervention (PB-049).
     * Consolidates UNASSIGNED and FAILED orders, supporting category filter, search, sort, and pagination.
     * Validates that the caller has Operations role (ADMIN or DISPATCHER).
     *
     * @param authHeader Bearer token
     * @param category   issue category ("ALL", "UNASSIGNED", "FAILED")
     * @param status     order status filter ("ALL", "UNASSIGNED", "FAILED")
     * @param search     keyword search across orderId, orderNumber, deliveryAddress, recipient, failure reason
     * @param page       0-based page number
     * @param size       page size
     * @param sort       sorting direction ("newest_first", "oldest_first")
     * @return ActionableOrdersPageDto containing matching actionable orders and summary counters
     */
    com.logistics.common.dto.ActionableOrdersPageDto getActionableOrders(
            String authHeader,
            String category,
            String status,
            String search,
            int page,
            int size,
            String sort);

    /**
     * Retrieves detailed information of a specific actionable order (UNASSIGNED or FAILED) for Operations triage (PB-049).
     * Validates that the caller has Operations role (ADMIN or DISPATCHER).
     *
     * @param authHeader Bearer token
     * @param orderId    order identifier
     * @return ActionableOrderDto
     */
    com.logistics.common.dto.ActionableOrderDto getActionableOrderDetail(
            String authHeader,
            String orderId);
}



