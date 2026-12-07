INSERT INTO `users` (`username`, `passwordHash`, `name`, `role`, `plan`, `isActive`)
VALUES ('reviewer', '$2a$10$hNHuCjrikgZNdbtcVNVhxu2vQzbRfIRmDQenfWQ4lofRln7EV4WXa', 'App Reviewer', 'user', 'pro', 1)
ON DUPLICATE KEY UPDATE `plan` = 'pro', `isActive` = 1;
