import React from 'react';

function ShipmentCount({ total }) {
  return (
    <p aria-live="polite">
      <span>{total.toLocaleString()}</span> matching shipments
    </p>
  );
}

export default React.memo(ShipmentCount);
