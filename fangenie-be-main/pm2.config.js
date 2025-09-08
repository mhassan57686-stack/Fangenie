module.exports = {
  apps: [
    {
      name: 'fangenie-be',
      script: 'app.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        DOTENV_PATH: '.env'
      },
      env_production: {
        NODE_ENV: 'production',
        DOTENV_PATH: '.env'
      },
      // Logging
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      error_file: 'logs/error.log',
      out_file: 'logs/out.log',
      // Performance
      max_memory_restart: '1G',
      // Monitoring
      watch: true,
      watch_delay: 1000,
      ignore_watch: ['node_modules', 'logs', 'public', 'uploads'],
      // Restart
      exp_backoff_restart_delay: 100,
      // Graceful shutdown
      kill_timeout: 3000,
      wait_ready: true,
      // Health check
      listen_timeout: 3000,
      // Process management
      autorestart: true,
      // Environment variables
      env_production: {
        NODE_ENV: 'production'
      }
    }
  ]
}; 