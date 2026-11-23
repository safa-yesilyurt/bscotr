package com.devsy.bsco.service;

import com.devsy.bsco.dto.AdminDashboardResponse;
import com.devsy.bsco.repository.ContactMessageRepository;
import com.devsy.bsco.repository.CustomerOrderRepository;
import com.devsy.bsco.repository.ProductRepository;
import com.devsy.bsco.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AdminDashboardService {
	private final ProductRepository productRepository;
	private final UserRepository userRepository;
	private final CustomerOrderRepository orderRepository;
	private final ContactMessageRepository contactMessageRepository;

	@Transactional(readOnly = true)
	public AdminDashboardResponse getSummary() {
		return new AdminDashboardResponse(
				productRepository.countByActiveTrue(),
				productRepository.count(),
				userRepository.count(),
				orderRepository.count(),
				orderRepository.sumTotalAmount(),
				contactMessageRepository.countByReadFalse());
	}
}
