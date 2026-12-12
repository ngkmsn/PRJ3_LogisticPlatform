package com.logistics.shipment.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * One finished delivery attempt (delivered or failed) in a driver's history.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public class DriverDeliveryDto {

    private String orderId;
    private String orderNumber;
    private String deliveryAddress;
    private String outcome;
    private Instant finishedAt;
    private Instant pickedUpAt;
    private BigDecimal totalAmount;
    private String failureReason;
    private String failureNotes;

    public DriverDeliveryDto() {
    }

    public DriverDeliveryDto(String orderId, String orderNumber, String deliveryAddress, String outcome,
                             Instant finishedAt, Instant pickedUpAt, BigDecimal totalAmount,
                             String failureReason, String failureNotes) {
        this.orderId = orderId;
        this.orderNumber = orderNumber;
        this.deliveryAddress = deliveryAddress;
        this.outcome = outcome;
        this.finishedAt = finishedAt;
        this.pickedUpAt = pickedUpAt;
        this.totalAmount = totalAmount;
        this.failureReason = failureReason;
        this.failureNotes = failureNotes;
    }

    public String getOrderId() { return orderId; }
    public void setOrderId(String orderId) { this.orderId = orderId; }

    public String getOrderNumber() { return orderNumber; }
    public void setOrderNumber(String orderNumber) { this.orderNumber = orderNumber; }

    public String getDeliveryAddress() { return deliveryAddress; }
    public void setDeliveryAddress(String deliveryAddress) { this.deliveryAddress = deliveryAddress; }

    public String getOutcome() { return outcome; }
    public void setOutcome(String outcome) { this.outcome = outcome; }

    public Instant getFinishedAt() { return finishedAt; }
    public void setFinishedAt(Instant finishedAt) { this.finishedAt = finishedAt; }

    public Instant getPickedUpAt() { return pickedUpAt; }
    public void setPickedUpAt(Instant pickedUpAt) { this.pickedUpAt = pickedUpAt; }

    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }

    public String getFailureReason() { return failureReason; }
    public void setFailureReason(String failureReason) { this.failureReason = failureReason; }

    public String getFailureNotes() { return failureNotes; }
    public void setFailureNotes(String failureNotes) { this.failureNotes = failureNotes; }
}
