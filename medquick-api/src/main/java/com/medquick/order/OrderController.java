package com.medquick.order;

import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.medquick.catalog.Medicine;
import com.medquick.catalog.MedicineRepository;

import lombok.Data;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "http://localhost:5173")
@RequiredArgsConstructor
public class OrderController {

    private final OrderRepository orderRepo;
    private final MedicineRepository medicineRepo;

    @GetMapping
    public List<PharmacyOrder> getOrders() {
        return orderRepo.findAllByOrderByIdDesc();
    }

    @PostMapping
    @Transactional
    public PharmacyOrder createOrder(@RequestBody CreateOrderRequest req) {
        if (req.getItems() == null || req.getItems().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cart cannot be empty");
        }

        PharmacyOrder order = PharmacyOrder.builder()
                .orderCode("MED-" + ThreadLocalRandom.current().nextInt(100000, 999999))
                .customerAddress(req.getCustomerAddress())
                .prescriptionFileName(req.getPrescriptionFileName())
                .status(OrderStatus.PLACED)
                .createdAt(LocalDateTime.now())
                .build();

        double total = 0.0;

        for (OrderItemReq itemReq : req.getItems()) {
            Medicine med = medicineRepo.findById(itemReq.getMedicineId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine not found: " + itemReq.getMedicineId()));

            if (Boolean.TRUE.equals(med.getPrescriptionRequired())
                    && (req.getPrescriptionFileName() == null || req.getPrescriptionFileName().isBlank())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Prescription required for " + med.getName());
            }

            if (med.getStockQty() < itemReq.getQuantity()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Insufficient stock for " + med.getName());
            }

            med.setStockQty(med.getStockQty() - itemReq.getQuantity());
            medicineRepo.save(med);

            double lineTotal = med.getPrice() * itemReq.getQuantity();
            total += lineTotal;

            order.addItem(OrderItem.builder()
                    .medicineId(med.getId())
                    .medicineName(med.getName())
                    .quantity(itemReq.getQuantity())
                    .unitPrice(med.getPrice())
                    .build());
        }

        order.setTotalAmount(total);
        return orderRepo.save(order);
    }

    @PatchMapping("/{id}/advance")
    @Transactional
    public PharmacyOrder advanceStatus(@PathVariable Long id) {
        PharmacyOrder order = orderRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        order.setStatus(order.getStatus().nextStage());
        return orderRepo.save(order);
    }

    @Data
    public static class CreateOrderRequest {
        private String customerAddress;
        private String prescriptionFileName;
        private List<OrderItemReq> items;
    }

    @Data
    public static class OrderItemReq {
        private Long medicineId;
        private Integer quantity;
    }
}