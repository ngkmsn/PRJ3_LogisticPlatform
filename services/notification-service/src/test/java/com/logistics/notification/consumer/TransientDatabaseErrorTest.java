package com.logistics.notification.consumer;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.sql.SQLException;

import static org.assertj.core.api.Assertions.assertThat;

/** Which failures the consumer retries before giving the event to the dead-letter topic. */
class TransientDatabaseErrorTest {

    @Test
    @DisplayName("A Postgres deadlock wrapped by Hibernate and JPA is retried")
    void deadlockIsTransient() {
        SQLException deadlock = new SQLException("ERROR: deadlock detected", "40P01");
        RuntimeException wrapped = new RuntimeException("arc", new jakarta.persistence.PersistenceException("flush", deadlock));
        assertThat(ShipmentNotificationConsumer.isTransientDatabaseError(wrapped)).isTrue();
    }

    @Test
    @DisplayName("A JPA optimistic lock failure is retried")
    void optimisticLockIsTransient() {
        assertThat(ShipmentNotificationConsumer.isTransientDatabaseError(
                new jakarta.persistence.OptimisticLockException("lock"))).isTrue();
    }

    @Test
    @DisplayName("Malformed events and other errors are not retried")
    void otherErrorsAreNotTransient() {
        assertThat(ShipmentNotificationConsumer.isTransientDatabaseError(new IllegalArgumentException("bad json"))).isFalse();
        assertThat(ShipmentNotificationConsumer.isTransientDatabaseError(
                new RuntimeException(new SQLException("syntax", "42601")))).isFalse();
    }
}
