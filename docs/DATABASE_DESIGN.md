# Database Design

## Collections
- `users`: _id, name, email (unique), passwordHash, role, createdAt, updatedAt
- `books`: _id, title, author, description, category, format, availability (count), rentalFee (minor units), coverImageId (GridFS _id), createdAt, updatedAt
- `rental_orders`: _id, userId, items (bookId, format, priceAtRental), status, total, orderDate, returnDate
- `carts`: _id, userId, items (bookId, quantity, format)

## Design Decisions
- Currency: LKR (integer, e.g., 500.00 -> 50000)
- Rental Period: 14 days
- Concurrency: Atomic updates on book inventory using `findAndModify` with inventory condition.
- Replication: Replica set needed for transactions.
