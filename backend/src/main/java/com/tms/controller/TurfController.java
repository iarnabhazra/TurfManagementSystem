package com.tms.controller;

import com.tms.model.Turf;
import com.tms.repository.TurfRepository;
import com.tms.model.Equipment;
import com.tms.repository.EquipmentRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/turfs")
public class TurfController {
    private final TurfRepository turfRepository;
    private final EquipmentRepository equipmentRepository;

    public TurfController(TurfRepository turfRepository, EquipmentRepository equipmentRepository) {
        this.turfRepository = turfRepository;
        this.equipmentRepository = equipmentRepository;
    }

    @GetMapping
    public List<Turf> list(@RequestParam(required = false, defaultValue = "") String city,
                           @RequestParam(required = false, defaultValue = "") String sport) {
        return turfRepository.findByCityContainingIgnoreCaseAndSportContainingIgnoreCase(city, sport);
    }

    @PostMapping
    public ResponseEntity<Turf> create(@RequestBody Turf turf) {
        Turf saved = turfRepository.save(turf);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> get(@PathVariable Long id) {
        return turfRepository.findById(id).map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/equipment")
    public ResponseEntity<?> equipmentForTurf(@PathVariable Long id) {
        java.util.List<Equipment> items = equipmentRepository.findByTurfId(id);
        return ResponseEntity.ok(items);
    }
}
