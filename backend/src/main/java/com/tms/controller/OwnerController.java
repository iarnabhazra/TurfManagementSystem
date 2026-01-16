package com.tms.controller;

import com.tms.dto.EquipmentDto;
import com.tms.dto.TurfDto;
import com.tms.model.Equipment;
import com.tms.model.Turf;
import com.tms.repository.BookingRepository;
import com.tms.repository.EquipmentRepository;
import com.tms.repository.TurfRepository;
import com.tms.repository.UserRepository;
import com.tms.model.User;
import org.springframework.security.core.context.SecurityContextHolder;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.Map;
import java.util.Optional;
import java.util.Objects;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import java.time.LocalDate;
import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/owner")
public class OwnerController {

    private final EquipmentRepository equipmentRepository;
    private final TurfRepository turfRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;

    public OwnerController(EquipmentRepository equipmentRepository, TurfRepository turfRepository, BookingRepository bookingRepository, UserRepository userRepository) {
        this.equipmentRepository = equipmentRepository;
        this.turfRepository = turfRepository;
        this.bookingRepository = bookingRepository;
        this.userRepository = userRepository;
    }

    private Long getAuthenticatedUserId() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null) return null;
        return userRepository.findByUsername(auth.getName()).map(User::getId).orElse(null);
    }

    @PostMapping("/equipment")
    @PreAuthorize("hasAuthority('OWNER')")
    public ResponseEntity<?> addEquipment(@Valid @RequestBody EquipmentDto equipmentDto) {
        if (equipmentDto == null || equipmentDto.getTurfId() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "turfId is required"));
        }
        Long userId = getAuthenticatedUserId();
        if (userId == null) return ResponseEntity.status(403).body(Map.of("message", "Unable to resolve authenticated owner"));
        // ensure owner owns the turf
        var turfOpt = turfRepository.findById(equipmentDto.getTurfId());
        if (turfOpt.isEmpty() || turfOpt.get().getOwnerId() == null || !Objects.equals(turfOpt.get().getOwnerId(), userId)) {
            return ResponseEntity.status(403).body(Map.of("message", "You do not own this turf"));
        }
        Equipment equipment = Equipment.builder()
                .turfId(equipmentDto.getTurfId())
                .name(equipmentDto.getName())
                .totalQuantity(equipmentDto.getTotalQuantity())
                .hourlyPrice(equipmentDto.getHourlyPrice())
                .flatPrice(equipmentDto.getFlatPrice())
                .build();
        Equipment saved = equipmentRepository.save(equipment);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/equipment")
    @PreAuthorize("hasAuthority('OWNER')")
    public ResponseEntity<?> listEquipment(@RequestParam(required = false) Long turfId) {
        Long userId = getAuthenticatedUserId();
        if (turfId != null) {
            var turf = turfRepository.findById(turfId);
            if (turf.isEmpty() || turf.get().getOwnerId() == null || !Objects.equals(turf.get().getOwnerId(), userId)) {
                return ResponseEntity.status(403).body(Map.of("message", "You do not own this turf"));
            }
            return ResponseEntity.ok(equipmentRepository.findByTurfId(turfId));
        }
        // list only equipment for turfs owned by authenticated user
        if (userId == null) return ResponseEntity.status(403).body(Map.of("message", "Unable to resolve authenticated owner"));
        var turfs = turfRepository.findAll().stream().filter(t -> t.getOwnerId() != null && Objects.equals(t.getOwnerId(), userId)).toList();
        var turfIds = turfs.stream().map(Turf::getId).toList();
        return ResponseEntity.ok(equipmentRepository.findAll().stream().filter(e -> turfIds.contains(e.getTurfId())).toList());
    }

    @DeleteMapping("/equipment/{id}")
    @PreAuthorize("hasAuthority('OWNER')")
    public ResponseEntity<?> deleteEquipment(@PathVariable Long id) {
        if (id == null) return ResponseEntity.badRequest().body(Map.of("message", "id is required"));
        var opt = equipmentRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();
        Long userId = getAuthenticatedUserId();
        if (userId == null) return ResponseEntity.status(403).body(Map.of("message", "Unable to resolve authenticated owner"));
        var eq = opt.get();
        var turfOpt = turfRepository.findById(eq.getTurfId());
        if (turfOpt.isEmpty() || turfOpt.get().getOwnerId() == null || !Objects.equals(turfOpt.get().getOwnerId(), userId)) {
            return ResponseEntity.status(403).body(Map.of("message", "You do not own this equipment's turf"));
        }
        equipmentRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("deleted", id));
    }

    @PutMapping("/equipment/{id}")
    @PreAuthorize("hasAuthority('OWNER')")
    public ResponseEntity<?> updateEquipment(@PathVariable Long id, @RequestBody EquipmentDto update) {
        if (id == null) return ResponseEntity.badRequest().body(Map.of("message", "id is required"));
        Optional<Equipment> e = equipmentRepository.findById(id);
        if (e.isEmpty()) return ResponseEntity.notFound().build();
        Equipment exist = e.get();
        Long userId = getAuthenticatedUserId();
        if (userId == null) return ResponseEntity.status(403).body(Map.of("message", "Unable to resolve authenticated owner"));
        var turfOpt = turfRepository.findById(exist.getTurfId());
        if (turfOpt.isEmpty() || turfOpt.get().getOwnerId() == null || !Objects.equals(turfOpt.get().getOwnerId(), userId)) {
            return ResponseEntity.status(403).body(Map.of("message", "You do not own this equipment's turf"));
        }
        if (update.getName() != null) exist.setName(update.getName());
        if (update.getTotalQuantity() != null) exist.setTotalQuantity(update.getTotalQuantity());
        if (update.getHourlyPrice() != null) exist.setHourlyPrice(update.getHourlyPrice());
        if (update.getFlatPrice() != null) exist.setFlatPrice(update.getFlatPrice());
        equipmentRepository.save(exist);
        return ResponseEntity.ok(exist);
    }

    @PutMapping("/turf/{id}")
    @PreAuthorize("hasAuthority('OWNER')")
    public ResponseEntity<?> updateTurf(@PathVariable Long id, @RequestBody TurfDto update) {
        if (id == null) return ResponseEntity.badRequest().body(Map.of("message", "id is required"));
        Optional<Turf> t = turfRepository.findById(id);
        if (t.isEmpty()) return ResponseEntity.notFound().build();
        Turf exist = t.get();
        Long userId = getAuthenticatedUserId();
        if (userId == null) return ResponseEntity.status(403).body(Map.of("message", "Unable to resolve authenticated owner"));
        if (exist.getOwnerId() == null || !Objects.equals(exist.getOwnerId(), userId)) {
            return ResponseEntity.status(403).body(Map.of("message", "You do not own this turf"));
        }
        if (update.getOpeningTime() != null) exist.setOpeningTime(update.getOpeningTime());
        if (update.getClosingTime() != null) exist.setClosingTime(update.getClosingTime());
        if (update.getDefaultSlotMinutes() != null) exist.setDefaultSlotMinutes(update.getDefaultSlotMinutes());
        if (update.getAmenities() != null) exist.setAmenities(update.getAmenities());
        if (update.getPhotos() != null) exist.setPhotos(update.getPhotos());
        if (update.getLat() != null) exist.setLat(update.getLat());
        if (update.getLng() != null) exist.setLng(update.getLng());
        if (update.getPricePerHour() != null) exist.setPricePerHour(update.getPricePerHour());
        if (update.getName() != null) exist.setName(update.getName());
        if (update.getAddress() != null) exist.setAddress(update.getAddress());
        if (update.getCity() != null) exist.setCity(update.getCity());
        if (update.getSport() != null) exist.setSport(update.getSport());
        turfRepository.save(exist);
        return ResponseEntity.ok(exist);
    }

    @PostMapping("/turf")
    @PreAuthorize("hasAuthority('OWNER')")
    public ResponseEntity<?> createTurf(@Valid @RequestBody TurfDto turfDto) {
        Long userId = getAuthenticatedUserId();
        if (userId == null) return ResponseEntity.status(403).body(Map.of("message", "Unable to resolve authenticated owner"));

        if (turfDto == null) return ResponseEntity.badRequest().body(Map.of("message", "turf data required"));

        Turf turf = Turf.builder()
            .ownerId(userId)
                .name(turfDto.getName())
                .address(turfDto.getAddress())
                .city(turfDto.getCity())
                .sport(turfDto.getSport())
                .lat(turfDto.getLat())
                .lng(turfDto.getLng())
                .pricePerHour(turfDto.getPricePerHour())
                .photos(turfDto.getPhotos())
                .amenities(turfDto.getAmenities())
                .openingTime(turfDto.getOpeningTime())
                .closingTime(turfDto.getClosingTime())
                .defaultSlotMinutes(turfDto.getDefaultSlotMinutes())
                .build();
        Turf saved = turfRepository.save(turf);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/turfs")
    @PreAuthorize("hasAuthority('OWNER')")
    public ResponseEntity<?> listTurfsByOwner() {
        Long userId = getAuthenticatedUserId();
        if (userId == null) return ResponseEntity.status(403).body(Map.of("message", "Unable to resolve authenticated owner"));
        return ResponseEntity.ok(turfRepository.findAll().stream().filter(t -> t.getOwnerId()!=null && t.getOwnerId().equals(userId)).toList());
    }

    @GetMapping("/bookings")
    @PreAuthorize("hasAuthority('OWNER')")
    public ResponseEntity<?> listBookingsByOwner(@RequestParam(required = false) Long turfId,
                                                 @RequestParam(required = false) String date,
                                                 @RequestParam(required = false) String status) {
        Long userId = getAuthenticatedUserId();
        if (userId == null) return ResponseEntity.status(403).body(Map.of("message", "Unable to resolve authenticated owner"));

        // turfs owned by this owner
        List<Turf> turfs = turfRepository.findAll().stream().filter(t -> t.getOwnerId() != null && t.getOwnerId().equals(userId)).toList();
        Set<Long> turfIds = turfs.stream().map(Turf::getId).collect(Collectors.toSet());
        final Set<Long> allowedTurfIds = (turfId != null) ? Set.of(turfId) : turfIds;

        if (turfId != null) {
            if (!turfIds.contains(turfId)) return ResponseEntity.status(403).body(Map.of("message", "You do not own this turf"));
        }

        List<com.tms.model.Booking> all = bookingRepository.findAll().stream().filter(b -> allowedTurfIds.contains(b.getTurfId())).collect(Collectors.toList());

        if (date != null) {
            try {
                LocalDate d = LocalDate.parse(date);
                LocalDateTime dayStart = d.atStartOfDay();
                LocalDateTime dayEnd = d.atTime(23, 59, 59);
                all = all.stream().filter(b -> !(b.getEndTime().isBefore(dayStart) || b.getStartTime().isAfter(dayEnd))).collect(Collectors.toList());
            } catch (Exception ex) {
                return ResponseEntity.badRequest().body(Map.of("message", "Invalid date format; expected YYYY-MM-DD"));
            }
        }

        if (status != null) {
            String st = status.trim().toUpperCase();
            all = all.stream().filter(b -> b.getStatus() != null && b.getStatus().toUpperCase().equals(st)).collect(Collectors.toList());
        }

        return ResponseEntity.ok(all);
    }

    @DeleteMapping("/turf/{id}")
    @PreAuthorize("hasAuthority('OWNER')")
    public ResponseEntity<?> deleteTurf(@PathVariable Long id) {
        if (id == null) return ResponseEntity.badRequest().body(Map.of("message", "id is required"));
        if (!turfRepository.existsById(id)) return ResponseEntity.notFound().build();
        // check ownership
        var turfOpt = turfRepository.findById(id);
        if (turfOpt.isEmpty()) return ResponseEntity.notFound().build();
        var turf = turfOpt.get();
        Long userId = getAuthenticatedUserId();
        if (userId == null) return ResponseEntity.status(403).body(Map.of("message", "Unable to resolve authenticated owner"));
        if (turf.getOwnerId() == null || !turf.getOwnerId().equals(userId)) {
            return ResponseEntity.status(403).body(Map.of("message", "You do not own this turf"));
        }

        // check for active bookings
        var bookings = bookingRepository.findByTurfIdAndStartTimeLessThanEqualAndEndTimeGreaterThanEqual(id, java.time.LocalDateTime.now().plusYears(100), java.time.LocalDateTime.now().minusYears(100));
        if (bookings != null && !bookings.isEmpty()) {
            return ResponseEntity.status(409).body(Map.of("message", "Cannot delete turf with existing bookings"));
        }
        turfRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("deleted", id));
    }
}
