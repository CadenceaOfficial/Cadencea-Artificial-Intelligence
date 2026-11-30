import { env } from "cloudflare:test";
import { describe, it, expect, vi } from "vitest";
import worker, { generateImage, normalizeNvidiaImage } from "../src";

const APP_ORIGIN = "https://cadenceaofficial.github.io";

describe("NVIDIA FLUX image results", () => {
	it("converts a successful NVIDIA JPEG artifact to a data URI", () => {
		expect(normalizeNvidiaImage({
			artifacts: [{ finishReason: "SUCCESS", base64: "/9j/2Q==" }],
		})).toEqual({ image: "data:image/jpeg;base64,/9j/2Q==" });
	});

	it("handles filtered and malformed image artifacts", () => {
		expect(normalizeNvidiaImage({
			artifacts: [{ finishReason: "CONTENT_FILTERED", base64: "AA==" }],
		})).toEqual({ failureCode: "SAFETY_BLOCKED" });
		expect(normalizeNvidiaImage({
			artifacts: [{ finishReason: "SUCCESS", base64: "not base64!" }],
		})).toEqual({ failureCode: "NO_IMAGE" });
	});

	it("sends NVIDIA's supported request using the configured secret", async () => {
		const fetchMock = vi.fn(async () => Response.json({
			artifacts: [{ finishReason: "SUCCESS", base64: "/9j/2Q==" }],
		}));
		vi.stubGlobal("fetch", fetchMock);

		try {
			const result = await generateImage(
				"a simple test image",
				{ FLUX_API_KEY: "test-nvidia-secret" },
				new AbortController().signal,
			);

			expect(result).toEqual({ image: "data:image/jpeg;base64,/9j/2Q==" });
			expect(fetchMock).toHaveBeenCalledTimes(1);
			const [url, init] = fetchMock.mock.calls[0];
			expect(url).toBe("https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-schnell");
			expect(init.headers.Authorization).toBe("Bearer test-nvidia-secret");
			expect(JSON.parse(init.body)).toEqual({
				prompt: "a simple test image",
				width: 1024,
				height: 1024,
				steps: 4,
				samples: 1,
				mode: "base",
			});
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it("reports an invalid NVIDIA key without exposing it", async () => {
		const fetchMock = vi.fn(async () => new Response(
			JSON.stringify({ detail: "unauthorized" }),
			{ status: 401, headers: { "Content-Type": "application/json" } },
		));
		vi.stubGlobal("fetch", fetchMock);

		try {
			const result = await generateImage(
				"a simple test image",
				{ FLUX_API_KEY: "test-nvidia-secret" },
				new AbortController().signal,
			);
			expect(result).toEqual({ failureCode: "KEY_INVALID" });
		} finally {
			vi.unstubAllGlobals();
		}
	});
});

describe("Worker request protections", () => {
	it("serves a health response without exposing credentials", async () => {
		const response = await worker.fetch(new Request("https://worker.test/"), env);

		expect(response.status).toBe(200);
		expect(await response.text()).toBe("Cadencea AI Worker is running");
		expect(response.headers.get("Cache-Control")).toBe("no-store");
	});

	it("rejects cross-origin requests before processing them", async () => {
		const response = await worker.fetch(new Request("https://worker.test/", {
			method: "POST",
			headers: {
				Origin: "https://attacker.example",
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ history: [] }),
		}), env);

		expect(response.status).toBe(403);
		expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
		await response.text();
	});

	it("requires a Firebase bearer token from an allowed browser origin", async () => {
		const response = await worker.fetch(new Request("https://worker.test/", {
			method: "POST",
			headers: {
				Origin: APP_ORIGIN,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ history: [{ role: "user", content: "hi" }] }),
		}), env);

		expect(response.status).toBe(401);
		expect(response.headers.get("Access-Control-Allow-Origin")).toBe(APP_ORIGIN);
		await response.text();
	});

	it("rejects an expired Firebase token without fetching signing keys", async () => {
		const now = Math.floor(Date.now() / 1000);
		const encode = (value) => btoa(JSON.stringify(value))
			.replace(/=/g, "")
			.replace(/\+/g, "-")
			.replace(/\//g, "_");
		const token = [
			encode({ alg: "RS256", kid: "test-key" }),
			encode({
				aud: "cadence-ai-37cdf",
				iss: "https://securetoken.google.com/cadence-ai-37cdf",
				sub: "test-user",
				exp: now - 10,
				iat: now - 120,
				auth_time: now - 180,
			}),
			"AA",
		].join(".");
		const fetchMock = vi.fn(() => {
			throw new Error("Signing keys must not be fetched for expired tokens");
		});
		vi.stubGlobal("fetch", fetchMock);

		try {
			const response = await worker.fetch(new Request("https://worker.test/", {
				method: "POST",
				headers: {
					Origin: APP_ORIGIN,
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
				body: JSON.stringify({ history: [{ role: "user", content: "hi" }] }),
			}), env);

			expect(response.status).toBe(401);
			expect(fetchMock).not.toHaveBeenCalled();
			await response.text();
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it("rejects oversized request bodies while reading the stream", async () => {
		const oversizedBody = JSON.stringify({ padding: "x".repeat(6 * 1024 * 1024) });
		const response = await worker.fetch(new Request("https://worker.test/", {
			method: "POST",
			headers: {
				Origin: APP_ORIGIN,
				"Content-Type": "application/json",
			},
			body: oversizedBody,
		}), env);

		expect(response.status).toBe(413);
		await response.text();
	});
});

describe("atomic daily usage quota", () => {
	it("enforces the limit under concurrent requests and releases failed reservations", async () => {
		const userId = `test-user-${crypto.randomUUID()}`;
		const day = "2026-11-28";
		const id = env.LIMITER.idFromName(userId);
		const limiter = env.LIMITER.get(id);
		const reserve = () => limiter.fetch("https://usage-limiter.internal/v1/quota", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ action: "reserve", bucket: "images", day }),
		});

		const results = await Promise.all(Array.from({ length: 60 }, reserve));
		const reservations = await Promise.all(results.map((response) => response.json()));
		const admitted = reservations.filter((result) => result.allowed);
		expect(admitted).toHaveLength(2);

		const releasedId = admitted[0].reservationId;
		const release = await limiter.fetch("https://usage-limiter.internal/v1/quota", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				action: "release",
				bucket: "images",
				day,
				reservationId: releasedId,
			}),
		});
		expect(release.status).toBe(200);
		await release.json();

		const afterRelease = await reserve();
		expect((await afterRelease.json()).allowed).toBe(true);

		const staleDayResponse = await limiter.fetch("https://usage-limiter.internal/v1/quota", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ action: "reserve", bucket: "images", day: "2026-11-27" }),
		});
		expect((await staleDayResponse.json()).allowed).toBe(false);

		const stillFull = await reserve();
		expect((await stillFull.json()).allowed).toBe(false);
	});

	it("rejects invalid internal quota actions", async () => {
		const id = env.LIMITER.idFromName(`invalid-test-${crypto.randomUUID()}`);
		const limiter = env.LIMITER.get(id);
		const response = await limiter.fetch("https://usage-limiter.internal/v1/quota", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ action: "reset", bucket: "images", day: "2026-11-28" }),
		});

		expect(response.status).toBe(400);
		await response.text();
	});
});

describe("rolling image generation quota", () => {
	it("limits simultaneous generation requests atomically per account", async () => {
		const userId = `parallel-image-generation-test-${crypto.randomUUID()}`;
		const limiter = env.LIMITER.get(env.LIMITER.idFromName(userId));
		const results = await Promise.all(Array.from({ length: 16 }, () => limiter.fetch(
			"https://usage-limiter.internal/v1/quota",
			{
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ action: "image-generation-reserve" }),
			},
		)));
		const reservations = await Promise.all(results.map((response) => response.json()));
		expect(reservations.filter((result) => result.allowed)).toHaveLength(2);
		expect(reservations.filter((result) => !result.allowed)).toHaveLength(14);
	});

	it("allows two per account, releases failed attempts, and expires usage after 48 hours", async () => {
		const originalNow = Date.now();
		vi.setSystemTime(new Date("2026-11-30T10:00:00.000Z"));
		const userId = `image-generation-test-${crypto.randomUUID()}`;
		const limiter = env.LIMITER.get(env.LIMITER.idFromName(userId));
		const request = (action, reservationId) => limiter.fetch("https://usage-limiter.internal/v1/quota", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ action, reservationId }),
		});

		try {
			const first = await request("image-generation-reserve");
			const firstResult = await first.json();
			const second = await request("image-generation-reserve");
			const secondResult = await second.json();
			const denied = await request("image-generation-reserve");
			expect(firstResult.allowed).toBe(true);
			expect(secondResult.allowed).toBe(true);
			expect((await denied.json()).allowed).toBe(false);

			await request("image-generation-release", firstResult.reservationId);
			const third = await request("image-generation-reserve");
			const thirdResult = await third.json();
			expect(thirdResult.allowed).toBe(true);

			await request("image-generation-commit", secondResult.reservationId);
			await request("image-generation-commit", thirdResult.reservationId);
			const stillLimited = await request("image-generation-status");
			expect((await stillLimited.json()).usage).toMatchObject({ used: 2, limit: 2, remaining: 0 });

			vi.setSystemTime(new Date(Date.now() + 48 * 60 * 60 * 1000 + 1));
			const expired = await request("image-generation-status");
			expect((await expired.json()).usage).toMatchObject({ used: 0, limit: 2, remaining: 2 });
		} finally {
			vi.setSystemTime(new Date(originalNow));
		}
	});
});
