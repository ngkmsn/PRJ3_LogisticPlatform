package com.logistics.shipment.config;

import jakarta.enterprise.context.ApplicationScoped;
import org.eclipse.microprofile.config.inject.ConfigProperty;

/**
 * The hub where drivers collect parcels. Orders carry only a delivery address, so every
 * assignment starts here, and auto-assignment ranks drivers by their real distance to it.
 */
@ApplicationScoped
public class PickupHubConfig {

    @ConfigProperty(name = "logistics.pickup.address", defaultValue = "Số 1 Tràng Tiền, Hoàn Kiếm, Hà Nội")
    String address;

    @ConfigProperty(name = "logistics.pickup.latitude", defaultValue = "21.02702")
    double latitude;

    @ConfigProperty(name = "logistics.pickup.longitude", defaultValue = "105.85611")
    double longitude;

    public PickupHubConfig() {
    }

    public PickupHubConfig(String address, double latitude, double longitude) {
        this.address = address;
        this.latitude = latitude;
        this.longitude = longitude;
    }

    public String getAddress() {
        return address;
    }

    public double getLatitude() {
        return latitude;
    }

    public double getLongitude() {
        return longitude;
    }
}
