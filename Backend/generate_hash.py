from Backend.security import get_password_hash

if __name__ == "__main__":
    password = "Password123@"
    h = get_password_hash(password)
    print("Hash for Password123@:")
    print(h)
