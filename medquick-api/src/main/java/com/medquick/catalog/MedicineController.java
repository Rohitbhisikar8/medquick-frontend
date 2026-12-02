package com.medquick.catalog;

import java.util.List;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/medicines")
@CrossOrigin(origins = {"http://localhost:5173", "https://TERA-VERCEL-URL.vercel.app"})
@RequiredArgsConstructor
public class MedicineController {
    private final MedicineRepository repo;

    @GetMapping
    public List<Medicine> getAll(@RequestParam(required = false) String q) {
        if (q == null || q.isBlank()) return repo.findAll();
        return repo.findByNameContainingIgnoreCaseOrSaltContainingIgnoreCase(q, q);
    }

    @PostMapping
    public Medicine add(@RequestBody Medicine med) {
        return repo.save(med);
    }
}