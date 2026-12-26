FROM php:8.5-fpm-bookworm
RUN docker-php-ext-install -j2 pdo_mysql pcntl
WORKDIR /srv/course
COPY . .
RUN php -r 'require "vendor/autoload.php";' \
 && chown -R www-data:www-data storage bootstrap/cache
USER www-data
CMD ["php-fpm", "-F"]
