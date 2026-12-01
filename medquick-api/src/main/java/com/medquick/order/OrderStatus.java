package com.medquick.order;

public enum OrderStatus {
    PLACED,
    ACCEPTED,
    PACKED,
    OUT_FOR_DELIVERY,
    DELIVERED,
    CANCELLED;

    public OrderStatus nextStage() {
        return switch (this) {
            case PLACED -> ACCEPTED;
            case ACCEPTED -> PACKED;
            case PACKED -> OUT_FOR_DELIVERY;
            case OUT_FOR_DELIVERY, DELIVERED -> DELIVERED;
            case CANCELLED -> throw new IllegalStateException("Cancelled order cannot advance");
        };
    }
}