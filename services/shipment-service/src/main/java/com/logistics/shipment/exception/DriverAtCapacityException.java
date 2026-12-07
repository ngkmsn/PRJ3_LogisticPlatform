package com.logistics.shipment.exception;

/**
 * Thrown when an operator tries to give an order to a driver who already carries the maximum number
 * of active orders (assigned, picked up or in transit). Mapped to HTTP 409 Conflict.
 */
public class DriverAtCapacityException extends RuntimeException {

    private final String driverId;
    private final long activeOrders;
    private final int limit;

    public DriverAtCapacityException(String driverId, String driverName, long activeOrders, int limit) {
        super(label(driverId, driverName) + " already has " + activeOrders + " active orders (limit " + limit
                + "). Choose another driver or wait until they finish a delivery.");
        this.driverId = driverId;
        this.activeOrders = activeOrders;
        this.limit = limit;
    }

    /** The dispatcher sees the driver's name; the id is only a fallback. */
    private static String label(String driverId, String driverName) {
        return driverName != null && !driverName.isBlank() ? driverName.trim() : "Driver '" + driverId + "'";
    }

    public String getDriverId() {
        return driverId;
    }

    public long getActiveOrders() {
        return activeOrders;
    }

    public int getLimit() {
        return limit;
    }
}
