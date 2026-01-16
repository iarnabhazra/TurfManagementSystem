package com.tms.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "owners")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Owner {
    @Id
    private Long id; // maps to users.id

    private String name;

    private String phone;
}
