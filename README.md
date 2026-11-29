# E-Commerce Application

A full-stack e-commerce web application built using HTML, CSS, JavaScript, Node.js, Express.js, and MongoDB. The application provides user authentication, product browsing, shopping cart, order management, product reviews, and an admin dashboard through a responsive web interface and RESTful backend APIs.

## Features

* User registration and login
* Secure password hashing
* JWT-based authentication
* Role-based access (user and admin)
* Protected routes
* User profile management and password change
* Product listing with search, category filter, price filter, and sorting
* Product details with stock status
* Product ratings and reviews
* Shopping cart with quantity controls
* Checkout and order placement
* Order history and order cancellation
* Contact form
* Admin dashboard (product management, order status updates, customer messages, sales statistics)
* RESTful API integration
* MongoDB database integration
* Responsive user interface

## Technologies Used

### Frontend

* HTML5
* CSS3
* JavaScript

### Backend

* Node.js
* Express.js
* REST APIs

### Database

* MongoDB
* Mongoose

### Authentication & Security

* JSON Web Token (JWT)
* bcryptjs
* Protected routes
* CORS

### Tools

* Git
* GitHub
* VS Code
* npm
* MongoDB Atlas
* Render
* Vercel

## Project Structure

```
E-Commerce/
│
├── frontend/
│   ├── images/
│   │   ├── headphones.png
│   │   ├── laptop.png
│   │   └── phone.png
│   │
│   ├── index.html
│   ├── shop.html
│   ├── product.html
│   ├── cart.html
│   ├── login.html
│   ├── register.html
│   ├── profile.html
│   ├── orders.html
│   ├── contact.html
│   ├── admin.html
│   ├── common.js
│   ├── script.js
│   ├── cart.js
│   ├── auth.js
│   ├── admin.js
│   └── style.css
│
├── backend/
│   ├── config/
│   │   └── db.js
│   │
│   ├── middleware/
│   │   ├── auth.js
│   │   └── rateLimit.js
│   │
│   ├── models/
│   │   ├── Message.js
│   │   ├── Order.js
│   │   ├── Product.js
│   │   └── User.js
│   │
│   ├── routes/
│   │   ├── admin.js
│   │   ├── auth.js
│   │   ├── contact.js
│   │   ├── orders.js
│   │   └── products.js
│   │
│   ├── utils/
│   │   ├── HttpError.js
│   │   └── helpers.js
│   │
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
└── .gitignore
```
