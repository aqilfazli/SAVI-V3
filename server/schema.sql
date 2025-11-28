-- SAVI Database Schema (PostgreSQL)
-- Smart Autonomous Vegetable Integrator

-- ===========================================
-- ENUM TYPES
-- ===========================================

CREATE TYPE role_type AS ENUM ('superadmin', 'admin', 'teknisi', 'customer');
CREATE TYPE account_status_type AS ENUM ('pending', 'active', 'suspended');
CREATE TYPE notification_type AS ENUM ('info', 'warning', 'error', 'success', 'system');
CREATE TYPE maintenance_status_type AS ENUM ('pending', 'in_progress', 'completed');
CREATE TYPE robot_status_type AS ENUM ('active', 'standby', 'error');

-- ===========================================
-- TABLES
-- ===========================================

-- Users Table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firebase_uid VARCHAR(255) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  full_name VARCHAR(255),
  profile_photo TEXT,
  role role_type NOT NULL DEFAULT 'customer',
  status account_status_type NOT NULL DEFAULT 'active',
  last_login TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT valid_status CHECK (
    (role = 'teknisi' AND status IN ('pending', 'active', 'suspended')) OR
    (role IN ('customer', 'admin', 'superadmin') AND status IN ('active', 'suspended'))
  )
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_firebase_uid ON users(firebase_uid);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_created_at ON users(created_at);

-- User Activity Logs Table
CREATE TABLE user_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action VARCHAR(100) NOT NULL,
  entity VARCHAR(100),
  entity_id UUID,
  details JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_activity_logs_user_id ON user_activity_logs(user_id);
CREATE INDEX idx_activity_logs_action ON user_activity_logs(action);
CREATE INDEX idx_activity_logs_created_at ON user_activity_logs(created_at);

-- Notifications Table
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type notification_type NOT NULL DEFAULT 'info',
  is_read BOOLEAN NOT NULL DEFAULT false,
  link_url VARCHAR(255),
  related_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  read_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_user_read ON notifications(user_id, is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

-- Forum Threads Table
CREATE TABLE forum_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(500) NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(100),
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  is_locked BOOLEAN NOT NULL DEFAULT false,
  view_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_forum_threads_user_id ON forum_threads(user_id);
CREATE INDEX idx_forum_threads_category ON forum_threads(category);
CREATE INDEX idx_forum_threads_created_at ON forum_threads(created_at DESC);

-- Forum Comments Table
CREATE TABLE forum_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES forum_threads(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  parent_id UUID REFERENCES forum_comments(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_forum_comments_thread_id ON forum_comments(thread_id);
CREATE INDEX idx_forum_comments_user_id ON forum_comments(user_id);
CREATE INDEX idx_forum_comments_parent_id ON forum_comments(parent_id);
CREATE INDEX idx_forum_comments_created_at ON forum_comments(created_at);

-- Products Table
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(12, 2) NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0,
  category VARCHAR(100),
  image_url TEXT,
  weight DECIMAL(10, 2),
  unit VARCHAR(50) DEFAULT 'kg',
  is_organic BOOLEAN DEFAULT false,
  harvest_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_is_active ON products(is_active);
CREATE INDEX idx_products_created_at ON products(created_at);

-- Orders Table
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  total_amount DECIMAL(12, 2) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  shipping_address TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT valid_order_status CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled'))
);

CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);

-- Order Items Table
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  price DECIMAL(12, 2) NOT NULL
);

CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);

-- Robot Status Table
CREATE TABLE robot_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  robot_name VARCHAR(100) NOT NULL UNIQUE,
  serial_number VARCHAR(100) NOT NULL UNIQUE,
  status robot_status_type NOT NULL DEFAULT 'standby',
  battery_level INTEGER CHECK (battery_level >= 0 AND battery_level <= 100),
  current_task VARCHAR(255),
  location VARCHAR(255),
  plant_height DECIMAL(10, 2),
  leaf_color VARCHAR(50),
  leaf_count INTEGER,
  basket_fill_percentage INTEGER CHECK (basket_fill_percentage >= 0 AND basket_fill_percentage <= 100),
  last_maintenance TIMESTAMP WITH TIME ZONE,
  next_maintenance TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_robot_status_status ON robot_status(status);
CREATE INDEX idx_robot_status_is_active ON robot_status(is_active);
CREATE INDEX idx_robot_status_created_at ON robot_status(created_at);

-- Sensor Data Table (Time Series)
CREATE TABLE sensor_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  robot_id UUID REFERENCES robot_status(id) ON DELETE SET NULL,
  sensor_type VARCHAR(100) NOT NULL,
  value DECIMAL(10, 2) NOT NULL,
  unit VARCHAR(50),
  location VARCHAR(255),
  is_normal BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sensor_data_robot_id ON sensor_data(robot_id);
CREATE INDEX idx_sensor_data_sensor_type ON sensor_data(sensor_type);
CREATE INDEX idx_sensor_data_created_at ON sensor_data(created_at DESC);
CREATE INDEX idx_sensor_data_robot_time ON sensor_data(robot_id, created_at DESC);

-- Maintenance Tasks Table
CREATE TABLE maintenance_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  robot_id UUID REFERENCES robot_status(id) ON DELETE SET NULL,
  technician_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  status maintenance_status_type NOT NULL DEFAULT 'pending',
  priority VARCHAR(50) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  scheduled_date DATE,
  completed_date DATE,
  notes TEXT,
  images TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_maintenance_tasks_technician_id ON maintenance_tasks(technician_id);
CREATE INDEX idx_maintenance_tasks_robot_id ON maintenance_tasks(robot_id);
CREATE INDEX idx_maintenance_tasks_status ON maintenance_tasks(status);
CREATE INDEX idx_maintenance_tasks_created_at ON maintenance_tasks(created_at DESC);

-- ===========================================
-- VIEWS (Optional but useful)
-- ===========================================

-- View untuk pending teknisi
CREATE VIEW pending_teknisi AS
SELECT id, email, full_name, created_at
FROM users
WHERE role = 'teknisi' AND status = 'pending'
ORDER BY created_at ASC;

-- View untuk active technicians
CREATE VIEW active_technicians AS
SELECT id, email, full_name
FROM users
WHERE role = 'teknisi' AND status = 'active';

-- View untuk recent notifications
CREATE VIEW recent_notifications AS
SELECT 
  n.id,
  n.user_id,
  u.email,
  n.title,
  n.message,
  n.type,
  n.is_read,
  n.created_at
FROM notifications n
JOIN users u ON n.user_id = u.id
WHERE n.is_read = false
ORDER BY n.created_at DESC
LIMIT 100;

-- ===========================================
-- FUNCTIONS
-- ===========================================

-- Function untuk update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger untuk users table
CREATE TRIGGER trigger_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Trigger untuk forum_threads table
CREATE TRIGGER trigger_forum_threads_updated_at
BEFORE UPDATE ON forum_threads
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Trigger untuk forum_comments table
CREATE TRIGGER trigger_forum_comments_updated_at
BEFORE UPDATE ON forum_comments
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Trigger untuk orders table
CREATE TRIGGER trigger_orders_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Trigger untuk robot_status table
CREATE TRIGGER trigger_robot_status_updated_at
BEFORE UPDATE ON robot_status
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Trigger untuk maintenance_tasks table
CREATE TRIGGER trigger_maintenance_tasks_updated_at
BEFORE UPDATE ON maintenance_tasks
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- ===========================================
-- COMMENTS (Documentation)
-- ===========================================

COMMENT ON TABLE users IS 'User table dengan Firebase UID dan role management';
COMMENT ON COLUMN users.firebase_uid IS 'Unique Firebase Authentication UID';
COMMENT ON COLUMN users.status IS 'Account status: pending (for teknisi), active, or suspended';

COMMENT ON TABLE notifications IS 'User notifications dengan tipe dan status read/unread';
COMMENT ON TABLE user_activity_logs IS 'Audit trail untuk semua aktivitas user';
COMMENT ON TABLE forum_threads IS 'Thread diskusi yang dapat dibuat oleh teknisi atau customer';
COMMENT ON TABLE forum_comments IS 'Komentar di thread forum';
COMMENT ON TABLE products IS 'Produk e-commerce yang dikelola admin/superadmin';
COMMENT ON TABLE orders IS 'Pesanan yang dibuat customer';
COMMENT ON TABLE order_items IS 'Item dalam pesanan';
COMMENT ON TABLE robot_status IS 'Status real-time robot termasuk sensor readings';
COMMENT ON TABLE sensor_data IS 'Time-series data dari BME280, soil moisture, BH1750';
COMMENT ON TABLE maintenance_tasks IS 'Tugas maintenance yang dikerjakan teknisi';
