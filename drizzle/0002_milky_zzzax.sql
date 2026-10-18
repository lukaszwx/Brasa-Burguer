ALTER TABLE `ingredientes` ADD `imagem` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `ingredientes` ADD `incluida` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `ingredientes` ADD `maxima` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `ingredientes` ADD `preco_extra_centavos` integer DEFAULT 0 NOT NULL;