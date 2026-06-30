import os
import sys

def scan_folder_for_large_files(folder_path, size_limit_mb=25):
    """
    Scan a folder and its subfolders for files exceeding the size limit.
    
    Args:
        folder_path: Path to the folder to scan
        size_limit_mb: Size limit in MB (default: 25)
    
    Returns:
        List of tuples (file_path, file_size_mb)
    """
    size_limit_bytes = size_limit_mb * 1024 * 1024  # Convert MB to bytes
    large_files = []
    
    # Check if folder exists
    if not os.path.exists(folder_path):
        print(f"Error: Folder '{folder_path}' does not exist!")
        return large_files
    
    if not os.path.isdir(folder_path):
        print(f"Error: '{folder_path}' is not a directory!")
        return large_files
    
    print(f"Scanning: {folder_path}")
    print(f"Looking for files larger than {size_limit_mb}MB...")
    print("-" * 60)
    
    # Walk through all directories and subdirectories
    for root, dirs, files in os.walk(folder_path):
        for file in files:
            file_path = os.path.join(root, file)
            
            try:
                # Get file size
                file_size = os.path.getsize(file_path)
                
                # Check if file exceeds the limit
                if file_size > size_limit_bytes:
                    file_size_mb = file_size / (1024 * 1024)
                    large_files.append((file_path, file_size_mb))
                    print(f"⚠️  LARGE FILE: {file_path}")
                    print(f"   Size: {file_size_mb:.2f} MB")
                    print("-" * 60)
                    
            except (OSError, PermissionError) as e:
                print(f"⚠️  Could not access: {file_path} - {e}")
                continue
    
    return large_files

def main():
    # Set the folder path
    folder_path = r"F:\About me Github\robotics"
    
    # Scan for files over 25MB
    large_files = scan_folder_for_large_files(folder_path, 25)
    
    # Print summary
    print("\n" + "=" * 60)
    print("SCAN COMPLETE")
    print("=" * 60)
    
    if large_files:
        total_size_mb = sum(size for _, size in large_files)
        print(f"Found {len(large_files)} files larger than 25MB")
        print(f"Total size of large files: {total_size_mb:.2f} MB")
        print("\nDetailed list:")
        for file_path, size_mb in large_files:
            print(f"  • {file_path} ({size_mb:.2f} MB)")
    else:
        print("✅ No files over 25MB found. All files are within the limit!")
    
    print("\n" + "=" * 60)

if __name__ == "__main__":
    main()