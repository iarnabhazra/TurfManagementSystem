package com.tms;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tms.dto.BookingDto;
import com.tms.dto.CreateBookingDto;
import com.tms.dto.EquipmentRequest;
import com.tms.dto.TurfDto;
import com.tms.model.Turf;
import com.tms.repository.TurfRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.http.MediaType.APPLICATION_JSON;

@SpringBootTest
@AutoConfigureMockMvc
public class OwnerBookingIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired TurfRepository turfRepository;

    @Test
    @WithMockUser(username = "owner1", authorities = {"OWNER"})
    public void ownerCreateTurfAndCreateBooking_thenGetBookingEquipment() throws Exception {
        // create turf directly in repository to avoid owner FK setup in test
        Turf turfEntity = new Turf();
        turfEntity.setName("Test Turf");
        Turf created = turfRepository.save(turfEntity);

        // create a booking via API (we'll post as a user)
        BookingDto b = new BookingDto();
        b.setTurfId(created.getId());
        b.setUserId(2L);
        b.setStartTime(LocalDateTime.now().plusDays(1));
        b.setEndTime(LocalDateTime.now().plusDays(1).plusHours(2));

        CreateBookingDto cb = new CreateBookingDto();
        cb.setBooking(b);
        cb.setEquipment(List.of());

        var bookingRes = mvc.perform(post("/api/bookings").contentType(APPLICATION_JSON).content(mapper.writeValueAsString(cb)))
                .andExpect(status().isOk())
                .andReturn();

        var booking = mapper.readTree(bookingRes.getResponse().getContentAsString());
        long bookingId = booking.get("id").asLong();

        // query booking equipment (should be empty list)
        mvc.perform(get("/api/bookings/" + bookingId + "/equipment")).andExpect(status().isOk()).andExpect(content().string("[]"));
    }
}
