 Task Manager (Node.js + AWS + NGINX)

A simple and responsive Task Manager web application built using Node.js and deployed on a cloud server (AWS EC2) with NGINX reverse proxy.

 Features

-  Add new tasks
-  Mark tasks as completed
-  Filter tasks (All / Active / Done)
-  Clean and modern UI
-  REST API backend
-  Deployed on AWS EC2

 Tech Stack

- Frontend: HTML, CSS, JavaScript
- Backend: Node.js (Express.js)
- Server: AWS EC2 (Ubuntu)
- Web Server: NGINX (Reverse Proxy)
- Version Control: Git & GitHub

 Live Demo

 http://65.1.85.180


 Installation (Local Setup)

1. Clone the repository:

git clone https://github.com/saisujan0703/Task-Manager.git
cd Task-Manager

2. Install dependencies:

npm install

3. Run the server:

node server.js

4. Open in browser:

http://localhost:3000


 Deployment (AWS + NGINX)

1. Launch EC2 Instance

- Ubuntu server
- Open ports: 22, 80, 3000

2. Install Node.js & Clone Project

git clone <repo-url>
cd Task-Manager
npm install
node server.js

3. Install NGINX

sudo apt update
sudo apt install nginx -y

4. Configure Reverse Proxy

Edit:

sudo nano /etc/nginx/sites-available/default

Replace with:

location / {
    proxy_pass http://localhost:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
}

Restart:

sudo systemctl restart nginx


 Screenshots

(Add your project screenshots here)


 Learning Outcomes

- Cloud deployment using AWS EC2
- Reverse proxy setup using NGINX
- Backend development with Node.js
- Handling real-world deployment issues


 Contributing

Feel free to fork this repo and improve it 


 License

This project is for educational purposes.


 Author

Balaji
GitHub: https://github.com/saisujan0703
