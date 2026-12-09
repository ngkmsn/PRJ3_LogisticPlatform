package com.logistics.notification.client;

import io.quarkus.mailer.Mail;
import io.quarkus.mailer.reactive.ReactiveMailer;
import jakarta.annotation.PreDestroy;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.eclipse.microprofile.config.inject.ConfigProperty;

import java.time.Duration;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Sends notification text as an email through the configured SMTP server (Mailpit locally and in
 * Docker, where the messages can be read at http://localhost:8025).
 *
 * <p>The Kafka consumer runs as an ordered blocking task on a Vert.x context. If the mail is sent
 * from that context (or from a worker that inherited it through context propagation), the mail
 * client queues its work behind the very task that is waiting for it, and the send only completes
 * after the wait gives up. The send therefore runs on a plain thread of this class's own pool,
 * where the mail client gets a fresh event-loop context, and the wait is bounded so a slow or
 * unreachable SMTP server fails the delivery (kept for retry) instead of hanging the transaction.
 */
@ApplicationScoped
public class EmailNotificationSender {

    @Inject
    ReactiveMailer mailer;

    @ConfigProperty(name = "notification.email.timeout", defaultValue = "PT30S")
    Duration timeout = Duration.ofSeconds(30);

    private final ExecutorService sendPool = Executors.newFixedThreadPool(2, new ThreadFactory());

    public EmailNotificationSender() {
    }

    EmailNotificationSender(ReactiveMailer mailer, Duration timeout) {
        this.mailer = mailer;
        this.timeout = timeout;
    }

    /** Sends a plain-text email; throws if the SMTP server rejects it, cannot be reached or is too slow. */
    public void send(String to, String subject, String body) {
        Mail mail = Mail.withText(to, subject, body);
        CompletableFuture<Void> sending = CompletableFuture.runAsync(
                () -> mailer.send(mail).await().atMost(timeout), sendPool);
        try {
            sending.get(timeout.toMillis(), TimeUnit.MILLISECONDS);
        } catch (TimeoutException e) {
            sending.cancel(true);
            throw new IllegalStateException("SMTP send timed out after " + timeout.toSeconds() + " s", e);
        } catch (ExecutionException e) {
            Throwable cause = e.getCause() != null ? e.getCause() : e;
            throw cause instanceof RuntimeException re ? re : new IllegalStateException(cause.getMessage(), cause);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while sending email", e);
        }
    }

    @PreDestroy
    void shutdown() {
        sendPool.shutdownNow();
    }

    private static final class ThreadFactory implements java.util.concurrent.ThreadFactory {
        private final AtomicInteger count = new AtomicInteger();

        @Override
        public Thread newThread(Runnable r) {
            Thread t = new Thread(r, "email-sender-" + count.incrementAndGet());
            t.setDaemon(true);
            return t;
        }
    }
}
