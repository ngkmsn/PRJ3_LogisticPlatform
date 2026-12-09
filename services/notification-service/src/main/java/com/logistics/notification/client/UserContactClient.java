package com.logistics.notification.client;

import java.util.Optional;

/** Looks up how to reach a user (their account email) in user-service. */
public interface UserContactClient {

    /** The user's email, or empty when the user does not exist or user-service cannot be reached. */
    Optional<String> findEmail(String userId);
}
