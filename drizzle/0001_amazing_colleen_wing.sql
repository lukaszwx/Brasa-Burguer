CREATE TABLE `configuracoes` (
	`id` text PRIMARY KEY NOT NULL,
	`dados` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `grupos` (
	`id` text PRIMARY KEY NOT NULL,
	`nome` text NOT NULL,
	`minimo` integer DEFAULT 0 NOT NULL,
	`maximo` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `ingredientes` (
	`id` text PRIMARY KEY NOT NULL,
	`produto_id` text NOT NULL,
	`nome` text NOT NULL,
	FOREIGN KEY (`produto_id`) REFERENCES `produtos`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `opcoes` (
	`id` text PRIMARY KEY NOT NULL,
	`grupo_id` text NOT NULL,
	`nome` text NOT NULL,
	`preco_centavos` integer DEFAULT 0 NOT NULL,
	`limite` integer DEFAULT 1 NOT NULL,
	`disponivel` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`grupo_id`) REFERENCES `grupos`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `produto_grupo` (
	`id` text PRIMARY KEY NOT NULL,
	`produto_id` text NOT NULL,
	`grupo_id` text NOT NULL,
	FOREIGN KEY (`produto_id`) REFERENCES `produtos`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`grupo_id`) REFERENCES `grupos`(`id`) ON UPDATE no action ON DELETE no action
);
