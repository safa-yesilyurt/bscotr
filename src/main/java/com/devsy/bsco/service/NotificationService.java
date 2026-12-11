package com.devsy.bsco.service;

import com.devsy.bsco.dto.NotificationResponse;
import com.devsy.bsco.model.Notification;
import com.devsy.bsco.model.Role;
import com.devsy.bsco.model.User;
import com.devsy.bsco.repository.NotificationRepository;
import com.devsy.bsco.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.Scheduled;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
@RequiredArgsConstructor
public class NotificationService {
	private final NotificationRepository notificationRepository;
	private final UserRepository userRepository;
	private final EmailService emailService;

	public Notification createForUser(User user, String type, String title, String message, String link) {
		Notification saved = saveForUser(user, type, title, message, link);
		emailService.sendNotification(user.getEmail(), title, message, link);
		return saved;
	}

	public Notification createForUserInApp(User user, String type, String title, String message, String link) {
		return saveForUser(user, type, title, message, link);
	}

	private Notification saveForUser(User user, String type, String title, String message, String link) {
		Notification notification = new Notification();
		notification.setUser(user);
		notification.setAudienceRole(Role.CUSTOMER);
		notification.setType(type);
		notification.setTitle(title);
		notification.setMessage(message);
		notification.setLink(link);
		return notificationRepository.save(notification);
	}

	public Notification createForAdmin(String type, String title, String message, String link) {
		Notification notification = new Notification();
		notification.setAudienceRole(Role.ADMIN);
		notification.setType(type);
		notification.setTitle(title);
		notification.setMessage(message);
		notification.setLink(link);
		Notification saved = notificationRepository.save(notification);
		userRepository.findByRole(Role.ADMIN)
				.ifPresent(admin -> emailService.sendNotification(admin.getEmail(), title, message, link));
		return saved;
	}

	@Transactional(readOnly = true)
	public List<NotificationResponse> findMine(User user) {
		Instant cutoff = Instant.now().minus(Duration.ofDays(1));
		var notifications = user.getRole() == Role.ADMIN
				? notificationRepository.findVisibleAdminNotifications(Role.ADMIN, cutoff)
				: notificationRepository.findVisibleCustomerNotifications(
						user.getId(), cutoff, PageRequest.of(0, 50));
		return notifications
				.stream()
				.map(NotificationResponse::from)
				.toList();
	}

	@Transactional(readOnly = true)
	public long unreadCount(User user) {
		if (user.getRole() == Role.ADMIN) {
			return notificationRepository.countByAudienceRoleAndReadFalse(Role.ADMIN);
		}
		return notificationRepository.countByUserIdAndReadFalse(user.getId());
	}

	public NotificationResponse markRead(User user, UUID id) {
		Notification notification = user.getRole() == Role.ADMIN
				? notificationRepository.findByIdAndAudienceRole(id, Role.ADMIN).orElseThrow()
				: notificationRepository.findByIdAndUserId(id, user.getId()).orElseThrow();
		if (!notification.isRead()) {
			notification.setRead(true);
			notification.setReadAt(Instant.now());
		}
		return NotificationResponse.from(notificationRepository.save(notification));
	}

	public void markAllRead(User user) {
		List<Notification> notifications = user.getRole() == Role.ADMIN
				? notificationRepository.findByAudienceRoleOrderByCreatedAtDesc(Role.ADMIN)
				: notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
		Instant readAt = Instant.now();
		notifications.stream()
				.filter(notification -> !notification.isRead())
				.forEach(notification -> notification.setReadAt(readAt));
		notifications.forEach(notification -> notification.setRead(true));
		notificationRepository.saveAll(notifications);
	}

	@Scheduled(cron = "0 0 * * * *")
	public void deleteExpiredReadCustomerNotifications() {
		notificationRepository.deleteExpiredReadNotifications(Instant.now().minus(Duration.ofDays(1)));
	}
}
