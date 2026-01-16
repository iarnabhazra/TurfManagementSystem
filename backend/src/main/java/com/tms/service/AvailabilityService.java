package com.tms.service;

import com.tms.model.Turf;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

@Service
public class AvailabilityService {
    // Placeholder: implement complex availability and slot generation logic here
    public List<LocalDateTime> findAvailableSlots(Long turfId, LocalDateTime from, LocalDateTime to) {
        return Collections.emptyList();
    }
}
