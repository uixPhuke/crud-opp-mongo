
const cluster = require('cluster');
const os = require('os');
const http = require('http');

const numCPUs = os.cpus().length;

if (cluster.isPrimary) {
    console.log(`Primary process ${process.pid} is running`);

    // Create worker processes
    for (let i = 0; i < numCPUs; i++) {
        cluster.fork();
    }

    // Detect worker exit
    cluster.on('exit', (worker, code, signal) => {
        console.log(`Worker ${worker.process.pid} died`);

        // Restart worker
        cluster.fork();
    });

} else {
    // Worker processes run HTTP server
    http.createServer((req, res) => {
        res.writeHead(200);
        res.end(`Hello from Worker ${process.pid}`);
    }).listen(3000);

    console.log(`Worker ${process.pid} started`);
}
