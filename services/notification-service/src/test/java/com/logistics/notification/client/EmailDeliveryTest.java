package com.logistics.notification.client;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** EMAIL delivery mode of DefaultNotificationPlatformClient. */
class EmailDeliveryTest {

    private final UserContactClient contacts = mock(UserContactClient.class);
    private final EmailNotificationSender sender = mock(EmailNotificationSender.class);
    private DefaultNotificationPlatformClient client;

    @BeforeEach
    void setUp() {
        client = new DefaultNotificationPlatformClient();
        client.setEmailDelivery("EMAIL", contacts, sender);
    }

    private NotificationPlatformRequest request(String recipient) {
        return new NotificationPlatformRequest(recipient, "PUSH", "Đơn hàng ORD-1 đã giao thành công",
                "Xin chào Nguyen Van An, đơn hàng ORD-1 đã được giao.", "NORMAL");
    }

    @Test
    @DisplayName("Looks up the customer's email and sends the notification to it")
    void sendsToCustomerEmail() {
        when(contacts.findEmail("cust-1")).thenReturn(Optional.of("customer@logistics.com"));
        NotificationPlatformRequest req = request("cust-1");

        NotificationPlatformResult result = client.sendNotification(req, "evt-1");

        assertThat(result.isSuccess()).isTrue();
        verify(sender).send("customer@logistics.com", "Đơn hàng ORD-1 đã giao thành công",
                "Xin chào Nguyen Van An, đơn hàng ORD-1 đã được giao.");
        // The stored notification shows the real channel and address.
        assertThat(req.getChannel()).isEqualTo("EMAIL");
        assertThat(req.getRecipient()).isEqualTo("customer@logistics.com");
    }

    @Test
    @DisplayName("A recipient that is already an email address is used as is")
    void usesEmailRecipientDirectly() {
        NotificationPlatformResult result = client.sendNotification(request("someone@example.com"), "evt-2");

        assertThat(result.isSuccess()).isTrue();
        verify(sender).send(anyString(), anyString(), anyString());
        verifyNoInteractions(contacts);
    }

    @Test
    @DisplayName("No email for the customer: nothing is sent and the failure can be retried")
    void noEmailFails() {
        when(contacts.findEmail("cust-unknown")).thenReturn(Optional.empty());

        NotificationPlatformResult result = client.sendNotification(request("cust-unknown"), "evt-3");

        assertThat(result.isSuccess()).isFalse();
        assertThat(result.getErrorMessage()).contains("No email address");
        verify(sender, never()).send(anyString(), anyString(), anyString());
    }

    @Test
    @DisplayName("An SMTP error is reported as a failed delivery, not thrown")
    void smtpErrorFails() {
        when(contacts.findEmail("cust-1")).thenReturn(Optional.of("customer@logistics.com"));
        doThrow(new IllegalStateException("Connection refused")).when(sender).send(anyString(), anyString(), anyString());

        NotificationPlatformResult result = client.sendNotification(request("cust-1"), "evt-4");

        assertThat(result.isSuccess()).isFalse();
        assertThat(result.getErrorMessage()).contains("Email delivery failed");
    }
}
