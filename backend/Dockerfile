FROM php:8.2-fpm-alpine

# Install Dependencies
RUN apk add --no-cache nginx git unzip libpng-dev libzip-dev zip

# Install PHP extensions
RUN docker-php-ext-install pdo pdo_mysql gd zip

# Install Composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

WORKDIR /var/www

# Increase network timeout & use reliable mirror for Composer
RUN composer config --global process-timeout 300 && \
    composer config -g repo.packagist composer https://packagist.org

# PHP Limits (Bumped to 500M)
RUN echo "upload_max_filesize = 500M" > /usr/local/etc/php/conf.d/uploads.ini && \
    echo "post_max_size = 500M" >> /usr/local/etc/php/conf.d/uploads.ini

# Note: We removed the duplicate Nginx client_max_body_size rule here to fix the 502 error!

# Copy Code
COPY . .

# Install Composer dependencies
RUN composer install --no-dev --optimize-autoloader

# Fix Permissions
RUN chown -R www-data:www-data /var/www/storage /var/www/bootstrap/cache

# Start script (Added -F to force PHP-FPM to stay awake in the foreground)
RUN echo '#!/bin/sh' > /start.sh && \
    echo 'nginx' >> /start.sh && \
    echo 'php-fpm -F' >> /start.sh && \
    chmod +x /start.sh

EXPOSE 80

CMD ["/start.sh"]
