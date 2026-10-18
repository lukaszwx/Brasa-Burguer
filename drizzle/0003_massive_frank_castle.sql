CREATE TABLE `avaliacoes_pedidos` (
	`id` text PRIMARY KEY NOT NULL,
	`pedido_id` text NOT NULL,
	`nome` text NOT NULL,
	`nota` integer NOT NULL,
	`comentario` text NOT NULL,
	`estado` text DEFAULT 'pendente' NOT NULL,
	`motivo` text DEFAULT '' NOT NULL,
	`resposta` text DEFAULT '' NOT NULL,
	`criado_em` integer NOT NULL,
	FOREIGN KEY (`pedido_id`) REFERENCES `pedidos`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `avaliacoes_pedidos_pedido_id_unique` ON `avaliacoes_pedidos` (`pedido_id`);--> statement-breakpoint
CREATE TABLE `pedidos` (
	`id` text PRIMARY KEY NOT NULL,
	`chave` text NOT NULL,
	`resumo` text NOT NULL,
	`nome` text NOT NULL,
	`endereco` text NOT NULL,
	`observacao` text NOT NULL,
	`recebimento` text NOT NULL,
	`estado` text DEFAULT 'preparado' NOT NULL,
	`token` text NOT NULL,
	`criado_em` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pedidos_chave_unique` ON `pedidos` (`chave`);--> statement-breakpoint
CREATE UNIQUE INDEX `pedidos_token_unique` ON `pedidos` (`token`);