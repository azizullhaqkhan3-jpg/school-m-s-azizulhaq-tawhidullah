ALTER TABLE `chat_messages`
ADD COLUMN `isGroup` BOOLEAN NOT NULL DEFAULT false;

UPDATE `chat_messages`
SET `isGroup` = true
WHERE `senderId` = `recipientId`;

CREATE INDEX `chat_messages_isGroup_idx` ON `chat_messages`(`isGroup`);