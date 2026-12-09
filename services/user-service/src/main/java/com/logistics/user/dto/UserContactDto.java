package com.logistics.user.dto;

import com.logistics.user.entity.User;

/**
 * The minimum another service needs to contact a user (for example notification-service sending
 * an email). Deliberately smaller than UserProfileDto: no status, timestamps or other profile data.
 */
public class UserContactDto {

    private String id;
    private String username;
    private String email;
    private String role;

    public UserContactDto() {
    }

    public UserContactDto(String id, String username, String email, String role) {
        this.id = id;
        this.username = username;
        this.email = email;
        this.role = role;
    }

    public static UserContactDto fromEntity(User user) {
        return new UserContactDto(user.getId(), user.getUsername(), user.getEmail(),
                user.getRole() != null ? user.getRole().name() : null);
    }

    public String getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getEmail() {
        return email;
    }

    public String getRole() {
        return role;
    }
}
