package com.logistics.order.lifecycle;

import com.logistics.common.model.OrderStatus;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

/** PICKED_UP sits between ASSIGNED and IN_TRANSIT: the driver has the parcel but has not set off. */
class PickedUpLifecycleTest {

    private final OrderLifecycleValidator validator = new OrderLifecycleValidator();

    @ParameterizedTest(name = "Valid: {0} -> {1}")
    @CsvSource({
            "ASSIGNED, PICKED_UP",
            "PICKED_UP, IN_TRANSIT",
            "PICKED_UP, CONFIRMED",
            "PICKED_UP, CANCELLED"
    })
    @DisplayName("Pickup is reachable from ASSIGNED and leads to transit, re-dispatch or cancellation")
    void validTransitions(OrderStatus from, OrderStatus to) {
        assertThat(validator.isValidTransition(from, to)).isTrue();
    }

    @ParameterizedTest(name = "Invalid: {0} -> {1}")
    @CsvSource({
            "PENDING, PICKED_UP",
            "CONFIRMED, PICKED_UP",
            "IN_TRANSIT, PICKED_UP",
            "DELIVERED, PICKED_UP",
            "CANCELLED, PICKED_UP",
            "PICKED_UP, PICKED_UP",
            "PICKED_UP, PENDING",
            "PICKED_UP, ASSIGNED",
            "PICKED_UP, DELIVERED"
    })
    @DisplayName("Pickup cannot be skipped into, reversed, or jump straight to delivered")
    void invalidTransitions(OrderStatus from, OrderStatus to) {
        assertThat(validator.isValidTransition(from, to)).isFalse();
    }

    @Test
    @DisplayName("PICKED_UP is not terminal")
    void notTerminal() {
        assertThat(validator.isTerminal(OrderStatus.PICKED_UP)).isFalse();
    }
}
