
import "./PaymentSection.css";

function formatMoney(amount) {
  return (
    "৳" +
    Number(amount || 0).toLocaleString("en-BD", {
      maximumFractionDigits: 2,
    })
  );
}

export default function PaymentSection({ bookingId, totalCost }) {
  const total = Number(totalCost || 0);
  const advance = Math.round(total * 0.2);
  const remaining = total - advance;

  return (
    <div className="payment-box">
      <div className="payment-box__top">
        <strong>Payment Information</strong>
        <span className="payment-demo-tag">COMING SOON</span>
      </div>

      <p className="payment-demo-note">
        Online payment is currently under development.
        This section is for demonstration purposes only.
        No real money is collected.
      </p>

      {bookingId && (
        <p className="payment-note">
          Booking ID: #{bookingId}
        </p>
      )}

      <dl className="payment-details">
        <dt>Total Estimated Cost</dt>
        <dd>{formatMoney(total)}</dd>

        <dt>20% Advance Payment</dt>
        <dd>{formatMoney(advance)}</dd>

        <dt>Remaining 80% Balance</dt>
        <dd>
          {formatMoney(remaining)}
          <span className="payment-cash-note">
            Payable after relocation is completed
          </span>
        </dd>

        <dt>Payment Status</dt>
        <dd>
          <span className="payment-status payment-status--pending">
            Not Available Yet
          </span>
        </dd>
      </dl>

      <div className="demo-payment-option">
        <div className="demo-payment-icon">
          <span>bKash</span>
        </div>

        <div>
          <strong>bKash</strong>
          <p>Online payment coming soon</p>
        </div>
      </div>

      <p className="payment-note">
        Online payment functionality will be available in a future update.
        No advance payment is processed through this section.
      </p>
    </div>
  );
}
