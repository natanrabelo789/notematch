import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import ChatWidget, { openChatWidget } from "@/components/ChatWidget";

/** Advance fake timers (wrapped in act) to flush the bot's typing delays. */
async function flush(ms = 600) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

function sendText(value: string) {
  const input = screen.getByPlaceholderText("Tire sua dúvida sobre os modelos...");
  fireEvent.change(input, { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
}

const sampleContext = {
  formLeadId: "lead-test-1",
  formData: {
    usage: "jogos pesados",
    budgetRange: "4000-6000",
    brand: "Lenovo",
  },
  budgetLabel: "de R$ 4.000 a R$ 6.000",
  compared: true,
  comparedNotebooks: ["Lenovo LOQ 15", "Acer Nitro V15"],
  recommendations: [
    {
      id: "lenovo-loq-15",
      name: "Lenovo LOQ 15",
      brand: "Lenovo",
      price: "R$ 5.999",
      priceValue: 5999,
      processor: "Intel Core i7",
      ram: "16GB",
      storage: "512GB",
      gpu: "RTX 4050",
      screen: '15.6"',
      description: "Gamer de entrada",
      reason: "Boa porta de entrada para games.",
      categories: ["gaming" as const],
    },
  ],
};

const fetchMock = vi.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve({ ok: true }),
  })
);

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("ChatWidget", () => {
  it("is not accessible before the user completes the main form", () => {
    const { container } = render(<ChatWidget />);
    expect(
      screen.queryByRole("button", { name: /Tirar dúvidas sobre a recomendação/i })
    ).not.toBeInTheDocument();
    expect(container.querySelector(".chat-window")).not.toBeInTheDocument();
  });

  it("does not unlock without form context", () => {
    const { container } = render(<ChatWidget />);
    act(() => {
      openChatWidget();
    });
    expect(container.querySelector(".chat-window")).not.toBeInTheDocument();
  });

  it("unlocks, opens, and sends form context to admin without opt-in or selection prompts", async () => {
    const { container } = render(<ChatWidget />);

    act(() => {
      openChatWidget(sampleContext);
    });
    await flush(400);

    expect(container.querySelector(".chat-window")).toHaveClass("active");
    expect(
      screen.getByText(/Vi que você acabou de receber suas recomendações/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Sim, quero o resumo/i)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Quero ajuda para escolher/i)
    ).not.toBeInTheDocument();

    const adminChatCall = fetchMock.mock.calls.find(
      ([url]) => url === "/api/admin/chats"
    );
    expect(adminChatCall).toBeTruthy();
  });

  it("opens and closes when the floating button is toggled after unlocking", async () => {
    const { container } = render(<ChatWidget />);
    act(() => {
      openChatWidget(sampleContext);
    });
    await flush(400);

    const fab = screen.getByRole("button", {
      name: /Tirar dúvidas sobre a recomendação/i,
    });

    expect(container.querySelector(".chat-window")).toHaveClass("active");

    fireEvent.click(fab);
    expect(container.querySelector(".chat-window")).not.toHaveClass("active");

    fireEvent.click(fab);
    expect(container.querySelector(".chat-window")).toHaveClass("active");
  });

  it("responds to user doubts without asking for email opt-in", async () => {
    render(<ChatWidget />);
    act(() => {
      openChatWidget(sampleContext);
    });
    await flush(400);

    sendText("Qual a garantia desse modelo?");
    await flush();
    expect(
      screen.getByText(/A garantia varia conforme o fabricante/i)
    ).toBeInTheDocument();

    sendText("A placa de vídeo roda jogos atuais?");
    await flush();
    expect(
      screen.getByText(/Um especialista pode entrar neste chat/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/deixe o melhor e-mail/i)).not.toBeInTheDocument();
  });
});
