package com.devsy.bsco.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import java.util.Properties;

@Configuration
public class MailConfiguration {
	@Bean
	public JavaMailSender javaMailSender(
			@Value("${spring.mail.host:}") String host,
			@Value("${spring.mail.port:587}") int port,
			@Value("${spring.mail.username:}") String username,
			@Value("${spring.mail.password:}") String password,
			@Value("${spring.mail.protocol:smtp}") String protocol,
			@Value("${spring.mail.properties.mail.smtp.auth:true}") boolean smtpAuth,
			@Value("${spring.mail.properties.mail.smtp.starttls.enable:true}") boolean startTls) {
		JavaMailSenderImpl sender = new JavaMailSenderImpl();
		sender.setHost(host);
		sender.setPort(port);
		sender.setUsername(username);
		sender.setPassword(password);
		sender.setProtocol(protocol);
		Properties properties = sender.getJavaMailProperties();
		properties.put("mail.smtp.auth", String.valueOf(smtpAuth));
		properties.put("mail.smtp.starttls.enable", String.valueOf(startTls));
		return sender;
	}
}
