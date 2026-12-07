package com.logistics.order.service;

import com.logistics.common.model.OrderStatus;
import com.logistics.common.security.JwtTokenProvider;
import com.logistics.order.entity.Order;
import com.logistics.order.entity.OrderStatusHistory;
import com.logistics.order.lifecycle.OrderLifecycleValidator;
import com.logistics.order.repository.OrderRepository;
import com.logistics.order.repository.OrderStatusHistoryRepository;
import com.logistics.order.repository.OutboxEventRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Order status follows the driver's progress reported by shipment-service events. */
@ExtendWith(MockitoExtension.class)
class ShipmentEventSyncTest {

    private static final String ORDER_ID = "ord-sync-1";

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private OrderStatusHistoryRepository statusHistoryRepository;

    @Mock
    private OutboxEventRepository outboxEventRepository;

    private OrderService orderService;

    @BeforeEach
    void setUp() {
        JwtTokenProvider jwt = new JwtTokenProvider(
                "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", 86400000L, "logistics-platform");
        orderService = new OrderService(orderRepository, statusHistoryRepository, outboxEventRepository, jwt,
                new OrderLifecycleValidator());
    }

    private Order orderIn(OrderStatus status) {
        Order order = new Order(ORDER_ID, "ORD-SYNC-1", "cust-1", status, "Le Thi Test", "0909123456",
                "50 Nguyen Thi Minh Khai, Quan 3", new BigDecimal("350000"), null);
        when(orderRepository.findByIdOrOrderNumber(ORDER_ID)).thenReturn(Optional.of(order));
        return order;
    }

    @Test
    @DisplayName("ORDER_PICKED_UP moves an assigned order to PICKED_UP and records it in history")
    void pickupMovesAssignedToPickedUp() {
        Order order = orderIn(OrderStatus.ASSIGNED);

        boolean changed = orderService.applyShipmentEvent(ORDER_ID, "ORDER_PICKED_UP", null);

        assertThat(changed).isTrue();
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PICKED_UP);
        ArgumentCaptor<OrderStatusHistory> history = ArgumentCaptor.forClass(OrderStatusHistory.class);
        verify(statusHistoryRepository).persist(history.capture());
        assertThat(history.getValue().getPreviousStatus()).isEqualTo(OrderStatus.ASSIGNED);
        assertThat(history.getValue().getNewStatus()).isEqualTo(OrderStatus.PICKED_UP);
        assertThat(history.getValue().getReason()).isEqualTo("Tài xế đã lấy hàng");
    }

    @Test
    @DisplayName("A picked-up order moves on to IN_TRANSIT when the driver starts delivering")
    void transitFollowsPickup() {
        Order order = orderIn(OrderStatus.PICKED_UP);

        assertThat(orderService.applyShipmentEvent(ORDER_ID, "ORDER_IN_TRANSIT", null)).isTrue();
        assertThat(order.getStatus()).isEqualTo(OrderStatus.IN_TRANSIT);
    }

    @Test
    @DisplayName("A failed delivery after pickup goes back to CONFIRMED for re-dispatch")
    void failureAfterPickupReopensDispatch() {
        Order order = orderIn(OrderStatus.PICKED_UP);

        assertThat(orderService.applyShipmentEvent(ORDER_ID, "ORDER_FAILED", "CUSTOMER_UNAVAILABLE")).isTrue();
        assertThat(order.getStatus()).isEqualTo(OrderStatus.CONFIRMED);
    }

    @Test
    @DisplayName("A late ORDER_PICKED_UP does not move an order that is already in transit backwards")
    void latePickupIsIgnored() {
        Order order = orderIn(OrderStatus.IN_TRANSIT);

        assertThat(orderService.applyShipmentEvent(ORDER_ID, "ORDER_PICKED_UP", null)).isFalse();
        assertThat(order.getStatus()).isEqualTo(OrderStatus.IN_TRANSIT);
        verify(statusHistoryRepository, never()).persist(any(OrderStatusHistory.class));
    }

    @Test
    @DisplayName("A duplicate DRIVER_ASSIGNED does not move a picked-up order back to ASSIGNED")
    void duplicateAssignmentIsIgnored() {
        Order order = orderIn(OrderStatus.PICKED_UP);

        assertThat(orderService.applyShipmentEvent(ORDER_ID, "DRIVER_ASSIGNED", null)).isFalse();
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PICKED_UP);
    }
}
