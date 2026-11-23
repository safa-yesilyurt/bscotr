package com.devsy.bsco;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class BscoApplication {

	public static void main(String[] args) {
		SpringApplication.run(BscoApplication.class, args);
	}

}
