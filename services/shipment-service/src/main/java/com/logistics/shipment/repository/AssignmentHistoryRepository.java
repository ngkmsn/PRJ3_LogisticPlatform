package com.logistics.shipment.repository;

import com.logistics.shipment.entity.AssignmentHistory;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;

import com.logistics.shipment.model.AssignmentActionType;

import java.util.Collection;
import java.util.List;

@ApplicationScoped
public class AssignmentHistoryRepository implements PanacheRepositoryBase<AssignmentHistory, String> {

    public List<AssignmentHistory> findByOrderIdOrderByCreatedAtAsc(String orderId) {
        if (orderId == null || orderId.trim().isEmpty()) {
            return List.of();
        }
        return list("orderId = ?1 order by createdAt asc", orderId.trim());
    }

    public List<AssignmentHistory> findByOrderId(String orderId) {
        return findByOrderIdOrderByCreatedAtAsc(orderId);
    }

    public List<AssignmentHistory> findByAssignmentIdOrderByCreatedAtAsc(String assignmentId) {
        if (assignmentId == null || assignmentId.trim().isEmpty()) {
            return List.of();
        }
        return list("assignmentId = ?1 order by createdAt asc", assignmentId.trim());
    }

    public List<AssignmentHistory> findByDriverAndActionTypes(String driverId, Collection<AssignmentActionType> actionTypes) {
        if (driverId == null || driverId.trim().isEmpty() || actionTypes == null || actionTypes.isEmpty()) {
            return List.of();
        }
        return list("newDriverId = ?1 and actionType in ?2 order by createdAt desc", driverId.trim(), actionTypes);
    }

    public long deleteByOrderId(String orderId) {
        if (orderId == null || orderId.trim().isEmpty()) {
            return 0;
        }
        return delete("orderId", orderId.trim());
    }
}
