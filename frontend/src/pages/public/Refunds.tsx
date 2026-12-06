// ==========================================
// FILE: frontend/src/pages/public/Refunds.tsx
// PURPOSE: Refund Policy: when you get your money back and how.
// ==========================================
import LegalPage, { Bullets, ContactLink, P, Section } from "../../components/legal/LegalPage";

export default function Refunds() {
  return (
    <LegalPage title="Refund Policy">
      <Section title="1. If an event is cancelled">
        <P>
          If the organiser or {"we"} cancel an event, every ticket for it stops working and you are refunded the full ticket price. You
          do not need to ask. You will get an email when the refund starts.
        </P>
      </Section>

      <Section title="2. If an event is paused or changed">
        <Bullets
          items={[
            "If we take an event down for review, sales stop but the tickets you already bought stay valid. If the event is later cancelled, you are refunded.",
            "If the date, time or venue changes, your tickets stay valid for the new details.",
            "If a change means you cannot attend, contact us. Whether you can get a refund then depends on the organiser and on the law.",
          ]}
        />
      </Section>

      <Section title="3. When something went wrong with a payment">
        <P>We refund the full amount if:</P>
        <Bullets
          items={[
            "you were charged twice for the same order;",
            "your payment arrived after the tickets had sold out or your reservation had ended, and we could not issue tickets;",
            "you paid an amount that does not match the order.",
          ]}
        />
      </Section>

      <Section title="4. If you simply change your mind">
        <P>
          Tickets are not refundable if you change your mind, unless the organiser agrees or the law says otherwise.
        </P>
        <Bullets
          items={[
            "Some organisers let buyers cancel and get an automatic refund until a set time before the event. If yours does, you will see a Cancel and refund button on your order page.",
            "Otherwise you can ask the organiser from your order page. Press Request a refund and tell them why. They decide, and we email you their answer.",
            "A refund cancels every ticket in the order, so it is not possible once a ticket has been used or given to someone else.",
          ]}
        />
        <P>You can also write to us with your order reference and we will ask the organiser for you.</P>
      </Section>

      <Section title="5. How refunds are paid, and how long they take">
        <Bullets
          items={[
            "Card payments, through Paystack or Stripe, go back to the card or account you used, automatically.",
            "M-Pesa payments are sent back to the phone number that paid. Our team does this by hand, so it can take a little longer.",
            "Timing depends on your bank or mobile provider. It is usually within a few working days, and sometimes up to 10 working days.",
          ]}
        />
      </Section>

      <Section title="6. How to ask">
        <P>
          Open the order in My account and use the refund buttons there, or email <ContactLink /> with your order reference (it starts
          with ORD- and is on your order page and receipt) and tell us what happened.
        </P>
      </Section>
    </LegalPage>
  );
}
// ==========================================
// END OF FILE: frontend/src/pages/public/Refunds.tsx
// ==========================================